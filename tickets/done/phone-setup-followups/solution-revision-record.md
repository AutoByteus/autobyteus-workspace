# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task from `/project_task_manager`, 2026-12-05) | PFU-001…PFU-005 | N/A | Approved (REQ-001…010); REQ-011 Ready for Approval (DEC-008) | BEH-001…006; REQ-001…011 | Basis for design of PFU-002…005 |
| SR-002 | Design | Architecture design on the SR-001 basis | — | No design | Design Ready (PFU-002…005); `Medium` / `High` | BEH-001…005; REQ-001…010 | Routed per handoff rules |
| SR-003 | Design (with a requirements clarification) | ARCH-REV-001 Fail (`architecture-review-revision-record.md`, `design-review-report.md`) | AR-001, AR-002 | Design Ready (SR-002), review Fail | Design Ready; requirements clarified (DEC-010, AC-015), approved within the direction; `Medium` / `High` | BEH-003, BEH-004; REQ-005, REQ-006, REQ-008 | Re-sent to architecture review |
| SR-004 | Design (verification) | Implementation `Unclear` (PFU-002 host precheck, run `47503431123`; `implementation-handoff.md`) | IMP-06 | Design Ready (SR-003), ARCH-REV-002 Pass | Design Ready; D-2 revised (precheck diagnostics, decided outcomes O-1…O-3); requirements unchanged; `Medium` / `High` | BEH-001, BEH-002; REQ-001…003 (verification only) | Sent to architecture review |
| SR-005 | Requirements + Design | User approval of DEC-008 A (2026-12-06); PTM confirmation | PFU-001 | REQ-011 Ready for Approval; no design | REQ-011 Approved (user), AC-016…AC-020, DEC-011; design D-6 Ready; `Medium` / `High` | BEH-006; REQ-011; UC-005; SCN-007 | Sent to architecture review |
| SR-006 | Design (verification) + evidence decision | Implementation `Unclear` (D-2 O-3, run `47618063469`; IR-002) | IMP-06 round 2; P-9 | Design Ready (SR-005), D-2 O-3 | D-2 replaced by a hosted ATS decision test; AC-001…003 verification changed (DEC-012); `Medium` / `High` | BEH-001, BEH-002; REQ-001…003; AC-001…AC-004 | Sent to architecture review |

## Revision Entries

### SR-001 — Bundle of the five phone-setup follow-ups

- Phase and classification: Requirements, `Initial Baseline`
- Triggering user feedback, Product package, investigation evidence, or role/report/round: the Task from `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`); `phone-setup-lan-self-admission/follow-ups.md` FU-001…FU-005
- Triggering finding IDs: PFU-001…PFU-005
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements Approved for REQ-001…REQ-010; REQ-011 Ready for Approval; design not yet written
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: BEH-001…006, REQ-001…011, AC-001…014, SCN-001…007, DEC-001…009
- Scenario-basis or scenario-validity changes: SCN-007 `Unclear` (not reproduced, P-3…P-5)
- Why this baseline or revision was recorded: first coherent baseline
- Canonical requirements, investigation and design sections changed: all (new)
- Supplemental artifacts added, changed or removed: none; prior ticket files linked read-only
- Product design evidence or product decisions incorporated: none
- Intended behavior changed: `Yes` (new baseline)
- Approval impact, exact approved requirements baseline, who approved, and approval reference: REQ-001…REQ-010 and their ACs approved by the Solution Designer within the direction; the user is informed in the message to `/project_task_manager` and in this conversation, 2026-12-05. The evidence refinement of PFU-002 (RFC 1918 already worked on an iOS 26.1 simulator; `100.64/10` is the documented block) keeps the requested four ranges (DEC-002). REQ-011 waits for the user's answer to DEC-008.
- Behavior-defining supplement versions and approval references: none
- Affected design/review basis invalidated or rebuilt: N/A
- Post-design task-size/risk classification and rationale changes: N/A
- Applied handoff-rule outcome / result-file reference: N/A (decision request to `/project_task_manager` for DEC-008)
- Downstream and architecture-review impact: N/A
- Remaining gaps, assumptions or blocked decisions: DEC-008 (`Needs user`); UNK-001; RSK-001…003
- Next action: architecture design for PFU-002…005; fold PFU-001 in as SR-002 when DEC-008 is answered

### SR-002 — Architecture design for PFU-002 … PFU-005

- Phase and classification: Design, `Refinement` (first design)
- Triggering user feedback, Product package, investigation evidence, or role/report/round: approved SR-001 basis; architecture investigation (investigation notes, Architecture Investigation Findings)
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: requirements Approved (REQ-001…010); no design
- Current authoritative requirements/design status: `design-spec.md` Ready for PFU-002…005; REQ-011 still waits for DEC-008
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: BEH-001…005; REQ-001…010; AC-001…014; design decisions in `design-spec.md`
- Scenario-basis or scenario-validity changes: none
- Why this baseline or revision was recorded: design completed
- Canonical requirements, investigation and design sections changed: `design-spec.md` (new); investigation notes, Architecture Investigation Findings
- Supplemental artifacts added, changed or removed: none
- Product design evidence or product decisions incorporated: none
- Intended behavior changed: `No`
- Approval impact: none (design approval by the user not required)
- Behavior-defining supplement versions and approval references: none
- Affected design/review basis invalidated or rebuilt: N/A (first design)
- Post-design task-size/risk classification and rationale changes: `task_size: Medium`, `architectural_risk: High` (ATS relaxation, new owner route, new host program read, release workflow step)
- Applied handoff-rule outcome / result-file reference: see `handoff.md`
- Downstream and architecture-review impact: independent architecture review per the rules
- Remaining gaps, assumptions or blocked decisions: DEC-008; UNK-001 (closed by the red-first dispatch run); RSK-001…003
- Next action: architecture review; DEC-008 folded in as SR-003 if the user answers before implementation is handed off

### SR-003 — Design revision for ARCH-REV-001

- Phase and classification: Design, `Design Impact`, with a requirements clarification within the direction
- Triggering user feedback, Product package, investigation evidence, or role/report/round: `/architecture_reviewer` ARCH-REV-001 Fail (run `architecture_reviewer_692ae3e3d4c940a682c1406d54becdf8`)
- Triggering finding IDs: AR-001 (port rule undefined for a node on this computer without a preferred port, MP-001: a non-loopback `local_container` would fall back to 443, the desktop's own node); AR-002 (`D-1…D-5` cited but not defined; name-rule cases for remote Docker nodes; stale class comment `node-network-service.ts` l.94 missing from the removal plan)
- Prior authoritative requirements/design status: requirements Approved at SR-001; design Ready at SR-002, review Fail
- Current authoritative requirements/design status: requirements Approved at SR-003; design Ready at SR-003
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: REQ-005, REQ-006 (text clarified); AC-015 (new); DEC-010 (new); design D-1…D-5 (now a "Design Decisions" section)
- Scenario-basis or scenario-validity changes: none (SCN-004 covers the new case)
- Why this baseline or revision was recorded: review findings resolved
- Canonical requirements, investigation and design sections changed: requirements (Status, REQ-005/006, AC-015, DEC-010, Traceability); design (Approval basis, Escalation trigger, Architecture Investigation Evidence rows, new Design Decisions section with the port-rule table and name-rule table, Terminology, Data Contract Validation rows, Removal plan, Interface Boundary Mapping, Dependency rules, File mapping, tests, Concrete Examples, Change sequence, Design Health)
- Supplemental artifacts added, changed or removed: none
- Product design evidence or product decisions incorporated: none
- Intended behavior changed: `Yes`, clarification of an edge case the requirements did not name (a node with no preferred port gets the first free port from 8443, 8443 when unreadable, never 443). Within the direction (no collision, no new behavior class).
- Approval impact, exact approved requirements baseline, who approved, and approval reference: approved by the Solution Designer within the direction; the user is informed in the SR-003 message to `/project_task_manager`, 2026-12-05. Baseline: REQ-001…010, AC-001…015 at SR-003.
- Behavior-defining supplement versions and approval references: none
- Affected design/review basis invalidated or rebuilt: SR-002 design rebuilt in the sections above; the reviewer's five non-blocking recommendations adopted (host-side precheck, 203.0.113.10 escalation trigger, tie-break, AC-004 check with `--repo-root` on mutated temp copies, smoke-skip wiring check)
- Post-design task-size/risk classification and rationale changes: unchanged, `Medium` / `High`
- Applied handoff-rule outcome / result-file reference: see `handoff.md`
- Downstream and architecture-review impact: re-review of AR-001, AR-002 and the touched sections
- Remaining gaps, assumptions or blocked decisions: DEC-008 (`Needs user`; it will come as SR-004 if answered before implementation handoff); RSK-001…003
- Next action: architecture re-review

### SR-004 — Transport-check diagnostics after the red-first run failed at the host precheck

- Phase and classification: Design, `Design Impact` (verification path only)
- Triggering user feedback, Product package, investigation evidence, or role/report/round: `/implementation_engineer` (run `implementation_engineer_da80a5c0545d403c9cd7e6df1bf1fc00`), `Unclear`. `release-ios.yml` run `47503431123` failed at `ios-transport-check.sh`'s host precheck: `curl` to `100.64.0.10` timed out.
- Triggering finding IDs: IMP-06; investigation P-6
- Prior authoritative requirements/design status: requirements Approved (SR-003); design Ready (SR-003, ARCH-REV-002 Pass)
- Current authoritative requirements/design status: requirements unchanged; design Ready (SR-004)
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: D-2 (verification of AC-001…003); the escalation trigger and the change sequence step 1
- Scenario-basis or scenario-validity changes: none
- Why this baseline or revision was recorded: the log does not establish a cause. A timeout fits a firewall drop (H1, every alias) as well as a runner route over `100.64/10` (H2, one alias). The loop stopped at the first alias, so the other aliases are untested. The design now gets the evidence in one run and decides each outcome in advance.
- Canonical requirements, investigation and design sections changed: investigation P-6; design approval basis, Escalation trigger, D-2, File mapping row for `ios-transport-check.sh`, Change sequence step 1
- Supplemental artifacts added, changed or removed: none
- Product design evidence or product decisions incorporated: none
- Intended behavior changed: `No`
- Approval impact: none
- Behavior-defining supplement versions and approval references: none
- Affected design/review basis invalidated or rebuilt: D-2 extended. The rest of SR-003 stands, including the completed PFU-003/004/005 implementation.
- Post-design task-size/risk classification and rationale changes: unchanged, `Medium` / `High`. O-1 changes the ephemeral CI runner's firewall for one interpreter, and only in CI.
- Applied handoff-rule outcome / result-file reference: see `handoff.md`
- Downstream and architecture-review impact: architecture review of the D-2 delta
- Remaining gaps, assumptions or blocked decisions: PFU-001 approved by the user (DEC-008 A, "i trust your reasonable suggestions", 2026-12-06). It is being explained to the user, and it comes as SR-005. RSK-001…003.
- Next action: architecture review of SR-004

### SR-005 — PFU-001: Allow on a network refusal

- Phase and classification: Requirements (`Requirement Gap` closed by the user's decision) and Design (`Refinement`)
- Triggering user feedback, Product package, investigation evidence, or role/report/round: the user, 2026-12-06: "to be honest, i trust your reasonable soggestions". He then had the problem explained step by step and confirmed it. His screenshot showed the dead end on his own Mac (P-7). `/project_task_manager`: "go ahead and fold it in as SR-005".
- Triggering finding IDs: PFU-001; DEC-008
- Prior authoritative requirements/design status: REQ-011 Ready for Approval; no design for PFU-001; design Ready at SR-004 for PFU-002…005
- Current authoritative requirements/design status: REQ-001…011 Approved; design Ready (PFU-001…005)
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: BEH-006, UC-005, REQ-011 (rewritten, `Should`), AC-016…AC-020 (new), SCN-007 (now a Supported Normal Scenario), DEC-008 (decided A by the user), DEC-011 (new: take the allow back when not confirmed); design D-6, DS-005
- Scenario-basis or scenario-validity changes: SCN-007 from `Unclear` to `Supported Normal Scenario`. The mechanism was observed on screen (P-7); the remote case is still not reproduced on two computers (P-3…P-5).
- Why this baseline or revision was recorded: the user decided DEC-008
- Canonical requirements, investigation and design sections changed:
  - requirements: Status, approval, BEH-006, UC-005, REQ-011, AC-016…020, SCN-007, DEC-008, DEC-011, Traceability, Readiness;
  - investigation: P-7, P-8;
  - design: approval basis, Intended Change, Change Scope, BEH-006 row, Design Health deferrals, D-6, DS-005, File mapping, Tests, Change sequence step 6.
- Supplemental artifacts added, changed or removed: none
- Product design evidence or product decisions incorporated: the user's screenshot (P-7)
- Intended behavior changed: `Yes` (new: PFU-001)
- Approval impact, exact approved requirements baseline, who approved, and approval reference:
  - REQ-011 was approved by the user, 2026-12-06, in the Solution Designer's conversation.
  - DEC-011 (take the allow back when not confirmed) is the Solution Designer's decision. It was told to the user as part of option A before his confirmation.
  - Baseline: REQ-001…011, AC-001…020 at SR-005.
- Behavior-defining supplement versions and approval references: none
- Affected design/review basis invalidated or rebuilt: additive (D-6). SR-004 and the implemented PFU-003/004/005 are unchanged. Overlap: `phoneAccessStore.ts`, `PhoneWayTab.vue` and the strings files are also touched by PFU-004.
- Post-design task-size/risk classification and rationale changes: unchanged, `Medium` / `High`. D-6 changes when a network allow is written, which is a trust decision, so it gets independent review.
- Applied handoff-rule outcome / result-file reference: see `handoff.md`
- Downstream and architecture-review impact: architecture review of D-6
- Remaining gaps, assumptions or blocked decisions: the remote case is proven by store tests only; RSK-001…003
- Next action: architecture review of SR-005

### SR-006 — The ATS proof without reachability

- Phase and classification: Design, `Design Impact` (verification), with an evidence decision (DEC-012)
- Triggering user feedback, Product package, investigation evidence, or role/report/round: `/implementation_engineer` IR-002, `Unclear` (D-2 outcome O-3). In run `47618063469` all five aliases timed out, the firewall and pf were disabled, and every route went to `lo0`.
- Triggering finding IDs: IMP-06 round 2; investigation P-9
- Prior authoritative requirements/design status: requirements Approved (SR-005); design Ready (SR-005)
- Current authoritative requirements/design status: requirements Approved at SR-006 (AC-001…AC-003 verification wording; DEC-012); design Ready at SR-006
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: AC-001…AC-003 (the expected outcome is now ATS's decision, not an open node; AC-005 keeps the end-to-end check); DEC-012 (new); design D-2 (replaced); the escalation trigger; File mapping; Change sequence steps 1 and 2
- Scenario-basis or scenario-validity changes: none
- Why this baseline or revision was recorded: the runner cannot make any non-loopback address answer. The cause is not established; local network privacy is plausible. ATS can be proven exactly without reachability, because it refuses with -1022 before connecting.
- Canonical requirements, investigation and design sections changed: requirements AC-001…003, DEC-012, Status; investigation P-9; design D-2 and the sections listed above
- Supplemental artifacts added, changed or removed: none
- Product design evidence or product decisions incorporated: none
- Intended behavior changed: `No`. The app behaviour (REQ-001…003) is unchanged; only how the automated check proves it changes.
- Approval impact, exact approved requirements baseline, who approved, and approval reference: DEC-012 is an evidence decision by the Solution Designer within the direction. The direction allows a simulator when no device is available; the physical-device check stays the user's optional AC-005. The user is informed in this conversation, 2026-12-06.
- Behavior-defining supplement versions and approval references: none
- Affected design/review basis invalidated or rebuilt: D-2 of SR-002…SR-004 is replaced. Its branch-only artefacts are removed: `ios-transport-check.sh`, `PrivateAddressTransportUITests`, its UITests Info.plist keys, the smoke skip and the workflow transport step. D-1, D-3…D-6 are unchanged.
- Post-design task-size/risk classification and rationale changes: unchanged, `Medium` / `High`. The release workflow step no longer touches the runner's network (no sudo, no aliases), which lowers that part of the risk.
- Applied handoff-rule outcome / result-file reference: see `handoff.md`
- Downstream and architecture-review impact: architecture review of the new D-2
- Remaining gaps, assumptions or blocked decisions: whether the simulator's ATS matches a device (UNK-001, RSK-001); the cause of P-9 (not needed any more)
- Next action: architecture review of SR-006
