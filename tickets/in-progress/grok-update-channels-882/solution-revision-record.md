# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-882 | N/A | N/A | Approved | UC-001 to 010, REQ-001 to 006, AC-001 to 010 | Requirements baseline |
| SR-002 | Design | SR-001 approved | N/A | N/A | Ready | The same | Design complete, Medium / Low |
| SR-003 | Requirements | User's answer, 2026-12-20 | N/A | Approved | Approved | UC-001, 002, 010, 011; REQ-002, 004, 007; AC-001, 002, 009 to 014; DEC-003, 005 to 007 | A button switches the channel |
| SR-004 | Design | SR-003 approved; Implementation Engineer's routing question | N/A | Ready | Ready | The same | The switch reuses the update path, Medium / Low |
| SR-005 | Requirements | User, 2026-12-20 | N/A | Approved | Approved | UC-012, REQ-008, AC-015, AC-016, DEC-008 | Release a new beta and check it |
| SR-006 | Requirements | Release smoke check; user, 2026-12-20 | release smoke, Grok rows | Approved | Approved | UC-013 to 024, REQ-008 to 017, AC-017 to 031, DEC-009 to 013 | Grok 2.x agent runs in this ticket, and real-Grok tests before the merge |
| SR-007 | Design | SR-006 approved | N/A | Ready (SR-004, built) | Ready | The same | Second part's design, Medium / High |

## Revision Entries

### SR-001 — Name the channel, show the newer one

- Classification: `Initial Baseline`
- Trigger: Task autobyteus-882 and the investigation of 2026-12-20
- Prior status: N/A; current: requirements `Approved`, design not started
- Why: the status was right per channel but did not say so
- Canonical sections changed: all of `requirements-doc.md` and `investigation-notes.md`
- Intended behavior changed: `Yes`
- Approval: the Solution Designer within the direction; the Task was read again first; the user was informed on 2026-12-20
- Remaining gaps: none that block; FU-001, FU-002 recorded
- Next action: design

### SR-002 — One answer carries version, channel and newer channel

- Classification: `Refinement` (design)
- Trigger: SR-001 approved
- Prior status: design N/A; current: design `Ready`
- Canonical sections changed: `design-spec.md`; architecture findings added to the notes
- Intended behavior changed: `No`
- Task size / risk: `Medium` / `Low`
- Handoff: see `handoff.md`
- Remaining gaps: live runs on Grok 2.x stay untested (FU-002)
- Next action: implementation

### SR-003 — One click instead of the terminal

- Classification: `Requirement Gap` (user change to intended behavior)
- Trigger: the user's conversation, 2026-12-20, while SR-002 was built and API/E2E had started
- Prior status: requirements `Approved` (SR-001); current: `Approved` (SR-003)
- Canonical sections changed: use cases, scope, REQ-002, REQ-004, REQ-007 (new), AC-011 to 014 (new), texts, decisions
- Intended behavior changed: `Yes`: AutoByteus runs the vendor's switch command when the user presses the button. Before,
  it only showed the command
- Approval: the user, quoted in the requirements' Document Status
- Affected basis: design SR-002 and API/E2E's unfinished run on it. The channel reading and the status text stay valid
- Next action: design

### SR-004 — The switch reuses the update path

- Classification: `Refinement` (design)
- Trigger: SR-003
- Prior status: design `Ready` (SR-002); current: `Ready`
- Canonical sections changed: `design-spec.md`, with the delta from SR-002
- Intended behavior changed: `No`
- Task size / risk: `Medium` / `Low`, re-judged because SR-002 named a switching command as an escalation trigger
- Evidence decision: API/E2E asked for substitutes because the machine was overloaded. None accepted: the heavy checks run
  once, on this revision, when the load allows
- Remaining gaps: a successful switch with a real account stays untested (FU-002)
- Next action: implementation

### SR-005 — Release a new beta and check it

- Classification: `Requirement Gap` (user addition)
- Trigger: the user, 2026-12-20: "please write in the requirements that we need to release a new beta for this and check it."
- Prior and current status: requirements `Approved`; design `Ready`, unchanged
- Intended behavior changed: `No` for the software. The Task's "no release" is replaced by one approved beta
- Approval: the user, quoted in the requirements' Document Status
- Downstream impact: delivery only. Implementation and API/E2E go on with SR-004

### SR-006 — Grok 2.x agents must run, and testing must prove it

- Classification: `Requirement Gap` (scope increase by the user)
- Trigger: the release smoke check of the merged first part: all three Grok rows failed on the founder's Grok 2.0.25 with
  `ACP_MCP_SERVER_NOT_READY`. The delivery engineer held the beta
- Prior and current status: requirements `Approved`
- Canonical sections changed: second part added to problem, use cases, scope, requirements, criteria, contracts, decisions; notes
- Intended behavior changed: `Yes`
- Approval: the user, 2026-12-20, quoted in the requirements' Document Status. The Task was read again: same direction
- My mistake, corrected: live runs on 2.x were out of scope (FU-002) although the button moves users to 2.x. REQ-015 and the rule in
  `TESTING.md` prevent a repeat; `docs/design-cases.md` Case 61
- Downstream impact: the beta waits (REQ-008). The first part stays as merged
- Open: DEC-013, the user's word for one signed-in check. Nothing else waits for it

### SR-007 — Ready when our own tool server was asked

- Classification: `Refinement` (design)
- Trigger: SR-006
- Prior status: design `Ready` (SR-004, first part, built and merged); current: `Ready` for the second part
- Canonical sections changed: `design-spec.md`, rewritten for the second part; the first part's text stays in git at `d82f742a4e`
- Intended behavior changed: `No`
- Task size / risk: `Medium` / `High`; independent review applies
- Remaining gaps: the signed-in plan answer for usage limits (U-3)
- Next action: architecture review
