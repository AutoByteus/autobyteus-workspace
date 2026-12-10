# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-83) | N/A | N/A | Approved | UC-001..UC-012; REQ-001..REQ-008; AC-001..AC-011; DEC-001..DEC-009 | Approved within the direction; architecture design next |
| SR-002 | Requirements | The user's added scope (Task comment, 2026-12-09: switch in place from the failure); two cuts told to the user during design | N/A | Approved (SR-001) | Approved | UC-003, UC-004, UC-013, UC-014; REQ-001, REQ-003, REQ-009, REQ-010; AC-011..AC-015; QR-002; DEC-004, DEC-010..DEC-014 | Approved within the direction; design continues on SR-002 |

## Revision Entries

### SR-001 — Failed turns shown everywhere, and a one-click Continue

- Phase and classification: Requirements, Initial Baseline
- Triggering evidence: the user's report (Task autobyteus-83, screenshot), server log, the operator run's traces (read only), PRB-001 and PRB-002 (reproduced on a built 1.5.16-beta.2 server with scripted Codex)
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements Approved; design not started
- IDs affected: all (baseline)
- Scenario-basis changes: N/A
- Why recorded: first coherent baseline
- Canonical sections changed: all (created)
- Supplements: `probes/prb-001-*`, `probes/prb-002-*` (evidence)
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Approval: Solution Designer within the direction (no `Needs user` decision; the Task leaves the continue mechanism to the team); user informed in the Solution Designer's conversation, 2026-12-09
- Behavior-defining supplements: none
- Design/review basis: N/A
- Classification: N/A before design
- Handoff: none yet
- Downstream impact: architecture design
- Remaining gaps: U-001..U-003 for design
- Next action: architecture investigation and design

### SR-002 — Switch in place from the failure card; reset read when shown; no card for an unsent input

- Phase and classification: Requirements, user change to intended behavior (added scope) plus two decided cuts
- Triggering evidence: the Task's comment (PTM, 2026-12-09, the user's words: offer the runtime/model switch where the usage-limit failure is shown, ideally switch then continue as one flow); the design investigation: Settings refuses a live run (`standalone-stopped-run-selection-updater.ts:116-121`), live roots can switch an agent in their gate (`standalone-agent-run-root.ts:193`, `root-team-run.ts:388`), `availableAgentRuntimes` gives each model's block and reset, `FallbackChooser.fallbackLaunch` picks from history and the node fallback without the router (`fallback-chooser.ts:131-139`)
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: requirements Approved (SR-001); design in progress, not handed off
- Current authoritative requirements/design status: requirements Approved (SR-002); design to be completed on SR-002
- IDs affected: new UC-013, UC-014, REQ-009, REQ-010, AC-012..AC-015, DEC-010..DEC-014; changed UC-003, UC-004, REQ-001, REQ-003 (guidance text no longer says "in Settings"), AC-011, QR-002, DEC-004; rejected scenarios added (unsent input, switch from an older card); peer runs' Continue/Switch to FU-002
- Scenario-basis changes: UC-013/UC-014 from the user's own words; the unsent input moved to Rejected (DEC-011)
- Why recorded: intended behavior changed
- Canonical sections changed: Document Status, Problem And Desired Outcome, Use Cases, Rejected Scenarios, Scope Guardrail, Requirements, Acceptance Criteria, UI requirements, QR-002, Decisions, Traceability, Architecture Phase Input
- Supplements: none new
- Product design evidence: N/A
- Intended behavior changed: Yes (added in-place switch; the two cuts)
- Approval: Solution Designer within the direction: the Task comment sets the direction and leaves what is offered and how it looks to the team; no `Needs user` decision. The two cuts were told to the user on 2026-12-09; SR-002 told to the user in the Solution Designer's conversation on 2026-12-10
- Behavior-defining supplements: none
- Design/review basis: design-spec.md written on SR-002
- Classification: N/A before design
- Handoff: none yet
- Downstream impact: architecture design
- Remaining gaps: U-001 (reproduction in `/mobile`) carried into the design
- Next action: complete the design
