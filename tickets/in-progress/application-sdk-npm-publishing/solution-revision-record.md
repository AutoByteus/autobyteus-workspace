# Solution Revision Record — application-sdk-npm-publishing (autobyteus-45)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-45) | N/A | N/A | Approved (Solution Designer within the direction; Ryan informed) | BEH-001..BEH-011, REQ-001..REQ-012, AC-001..AC-011 | Requirements approved; architecture design next |

## Revision Entries

### SR-001 — Outside-repository application authoring: published packages, engine from the AutoByteus installation

- Phase and classification: Requirements, `Initial Baseline`
- Triggering input: Project Task autobyteus-45 and its attached proposal (Task A); investigation 2026-12-02, including the v1.5.14 engine probe
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements Approved; design not yet created
- IDs affected: all (baseline)
- Scenario-basis changes: SCN-001..SCN-007 established
- Why recorded: first coherent baseline, approved within the Task's direction
- Canonical sections changed: all of `requirements-doc.md`; `investigation-notes.md` created; `follow-ups.md` (FU-001)
- Supplemental artifacts: none
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline). Refinements of the Task's proposal: the standalone host is obtained from the developer's AutoByteus installation (DEC-001); `pack` no longer needs the engine, its engine check stays in `validate` (DEC-002)
- Approval: Solution Designer within the direction (the Task leaves the host, versioning and publishing to the worker); Ryan informed in the Solution Designer's conversation, 2026-12-02
- Behavior-defining supplements: none
- Design/review basis: N/A
- Task-size/risk classification: N/A (before design)
- Handoff: none yet
- Downstream impact: none yet
- Remaining gaps: owner actions (npm org, credential) needed before publishing; RSK-002 (autobyteus-39 overlap)
- Next action: architecture design

### SR-002 — Cross-version engine contract needs a DESIGN.md rule 9 exception

- Phase and classification: Mixed (design investigation found a `Requirement Gap`)
- Triggering input: architecture reading gate, DESIGN.md rule 9; probes of the released v1.5.14 engine (version read, older-engine refusal)
- Triggering finding IDs: N/A (designer's own finding)
- Prior status: requirements Approved (SR-001); design not created
- Current status: requirements `Ready for Approval` for REQ-013 / DEC-007 (REQ-001..REQ-012 stay approved); design `Draft`, paused after the data contract
- IDs affected: REQ-013 (new), DEC-007 (new); REQ-007 depends on DEC-007
- Scenario-basis changes: none
- Why recorded: a published devkit calling the installed AutoByteus engine is a contract between separately released software; DESIGN.md rule 9 forbids that except for named exceptions set by the founder
- Canonical sections changed: requirements (REQ-013, DEC-007, readiness); design-spec created (approval basis, current state, evidence, data contract and validation); investigation notes (architecture findings)
- Supplemental artifacts: none
- Intended behavior changed: Yes (a new compatibility promise, REQ-013)
- Approval impact: REQ-013 needs Ryan; asked in the Solution Designer's conversation, 2026-12-02
- Design/review basis: data contract validated by probes; rest of the design waits
- Task-size/risk classification: N/A (design incomplete)
- Handoff: none
- Remaining gaps: DEC-007; owner actions before publishing
- Next action: wait for Ryan's answer on DEC-007, then complete the design

### SR-003 — Ryan decides DEC-007; requirements approved again; design completed

- Phase and classification: Mixed (`Refinement`)
- Triggering input: Ryan, 2026-12-02, asked for the designer's suggestion, then: "Yeah your suggestion should be reasonable because it's not like sometimes refactor is needed or yeah we want to achieve the best architecture"
- Prior status: requirements `Ready for Approval` (REQ-013); design `Draft` (paused)
- Current status: requirements `Approved`; design `Ready`
- IDs affected: REQ-013 (Ryan's condition added: a deliberate break through a new major devkit version and a raised minimum is allowed when a refactor needs it), DEC-007 (decided by Ryan), REQ-003 (in-repo apps name the repository server explicitly; no repository detection in the published devkit), REQ-007 / AC-007 (refuse below a recorded minimum), DEC-008 (new, minimum rule)
- Intended behavior changed: Yes. REQ-013 approved by Ryan; REQ-003 and REQ-007 refinements are solution details within the direction (Solution Designer; Ryan informed in the design-complete message)
- Canonical sections changed: requirements (status, REQ-003, REQ-007, REQ-013, AC-007, DEC-007, DEC-008, readiness); design-spec completed; DESIGN.md rule 9 third exception written; follow-ups FU-002
- Design/review basis: complete design at SR-003
- Task-size/risk classification: Large / High (see design spec)
- Next action: handoff per rules
