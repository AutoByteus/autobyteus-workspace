# Solution Revision Record — autobyteus-863

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Requirements + Design) | Task autobyteus-863 (founder via PTM), 2026-12-16 | N/A | N/A | Requirements Approved; design Ready | UC-001…UC-006; REQ-001…REQ-004; AC-001…AC-005; DEC-001…DEC-003 | Small / Low; routed per handoff rules |
| SR-002 | Requirements | The user's request in this conversation, 2026-12-16: release this ticket | N/A | Requirements Approved (SR-001); design Ready | Requirements Approved (SR-002; DEC-004 kind open for the user); design Ready (unchanged) | UC-007; REQ-005; AC-006; DEC-004 | Release added; implementation unaffected; package informed |
| SR-003 | Requirements | CRR-001 F-001 after the beta.5 iOS rejection; the user's answer, 2026-12-16 | F-001 | Requirements Approved (SR-002) | Requirements Approved (SR-003) | REQ-005, AC-006, DEC-004, DEC-005 | Fix forward as `v1.5.19-beta.1`; no software change |

## Revision Entries

### SR-001 — Settings model menu opens runtimes in place (729 REQ-015 delivered here)

- Phase and classification: Initial Baseline
- Trigger: Task autobyteus-863 and the founder's screenshot
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements Approved (Solution Designer within the direction; user informed); design Ready
- IDs affected: all of the above
- Scenario-basis changes: N/A
- Why recorded: first coherent baseline
- Canonical sections: all new
- Supplements: 729 Product DC-08, VIS-017, VIS-018 (approved 2026-12-15); founder screenshot
- Product design incorporated: DC-08 as the normative look
- Intended behavior changed: Yes (new baseline)
- Approval impact: SR-001, approved by the Solution Designer within the direction; reference: the autobyteus-863 result message, 2026-12-16
- Behavior-defining supplement approval: 729 ui-ux-spec line 11 (2026-12-15)
- Design/review basis invalidated or rebuilt: N/A
- Classification: `Small` / `Low` (one binding, existing drill-in mode)
- Coordination: 729's designer run was not active (send refused). The PTM was informed and asked to note on autobyteus-729 that REQ-015/AC-023 is delivered by 863 (DEC-002).
- Applied handoff outcome: see `handoff-sr-001.md`
- Remaining gaps: R-1 (729 duplicate edit, depends on the PTM note); ASM-001 (validated by probe)
- Next action: route per handoff rules

### SR-002 — Release added at the user's request

- Phase and classification: Requirement Gap (user change to intended scope)
- Trigger: the user, in the Solution Designer's conversation, 2026-12-16: "please write the release for this ticket. We need to do release write the release in the requirement"
- Triggering finding IDs: N/A
- Prior status: requirements Approved (SR-001); design Ready; implementation done (`04ad2a2354`, `37f290b702`); API/E2E in progress
- Current status: requirements Approved (SR-002) by the user; DEC-004 (beta or stable) is `Needs user`, recommended Beta. Design Ready, unchanged.
- IDs affected: UC-007, REQ-005, AC-006, DEC-004 (new). The Out Of Scope line "Any release" is replaced. Stakeholder constraint updated.
- Scenario-basis changes: UC-007 is a Supported Normal Scenario (the user's request; RELEASE.md Release Decision)
- Why recorded: the user replaced the Task's "No release"
- Canonical sections changed: requirements Document Status, Stakeholders, Use Cases, Scope Guardrail, Requirements, Acceptance Criteria, Decisions, Traceability. Investigation notes Clarifications. Design spec approval basis and Change Scope (no design change).
- Supplements: none
- Intended behavior changed: Yes (a release is now required)
- Approval impact: SR-002 approved by the user (reference above). The kind is still open: delivery asks at verification if it is not answered before then.
- Affected design/review basis: none. Implementation and API/E2E results stay valid (no code change).
- Classification: unchanged, `Small` / `Low`
- Applied handoff outcome: `handoff-sr-002.md`
- Remaining gaps: DEC-004 (kind)
- Next action: the package continues through API/E2E to delivery; delivery releases per REQ-005 and RELEASE.md

### SR-003 — Release recovery after the iOS 1.5.18 rejection

- Phase and classification: Requirement Gap (release recovery scope), from the code reviewer's failure-origin review CRR-001 F-001, after API-REV-002 and delivery DR-002
- Trigger: `v1.5.18-beta.5` (user-chosen Beta, DEC-004) was published for Desktop, Android and Server. The iOS upload was rejected: Apple had approved 1.5.18 and closed that train (90186/90062). The cause is ours and deterministic, so a rerun or a `1.5.18-beta.6` fails again.
- Prior status: requirements Approved (SR-002)
- Current status: Approved. DEC-005 decided **(b)** by the user: fix forward with `v1.5.19-beta.1`, skip a 1.5.18 stable. (a) was recommended and not taken.
- IDs affected: REQ-005, AC-006, DEC-004 (resolved Beta), DEC-005 (new)
- Intended behavior changed: Yes. REQ-005 and AC-006 now name the fix-forward release `v1.5.19-beta.1`. The beta line moves to 1.5.19, and there will be no `v1.5.18` stable.
- Approval: the user, 2026-12-16, to the delivery engineer, relayed verbatim: “let's do it like a 19 beta 1 ... let's go 19 beta 1 ... even though we haven't released the stable version for 18, let's do it. Because I think we can skip it for now.”
- Design impact: none, no software change. Small / Low stands.
- Follow-ups: FU-004 (release base vs App Store approved version), recorded by the code reviewer
- Next action: Delivery cuts `v1.5.19-beta.1` with `--base 1.5.19`. Before that it refreshes `personal` and the tags and reruns the checks before tagging, and it runs the iOS floor check (API-07) on the proposed checkout. Then it watches all four workflows and reports beta.5 as partial. No software change or merge again.
