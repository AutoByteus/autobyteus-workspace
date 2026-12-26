# Solution Revision Record — autobyteus-959

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved | All | Approved by the user, 2026-12-26, DEC-001: yes |
| SR-002 | Design | Architecture investigation and design | N/A | SR-001, no design | Design Ready | AC-003, AC-005, UC-006, REQ-004 (wording); all in design | Medium size, High risk |

### SR-001 — Working agents continue by themselves after an account switch

- Classification: Initial Baseline. Trigger: Task `autobyteus-959`.
- Requirements status: Approved. Design: N/A.
- Why recorded: basis for the user's approval.
- Intended behavior changed: Yes, it replaces "a stopped agent is not continued by itself" of autobyteus-498 (UC-005, part of REQ-006).
- Approval: the user, 2026-12-26: REQ-001 and REQ-002 ("not so much different from ... automatic upgrade ... due to a [account] switch"), then DEC-001 yes ("that would be really good if we can also do that"). DEC-002 to 004 decided by the Solution Designer within the direction and told to him.
- Supplements, Product design, size/risk, handoff: N/A yet.
- Next action: architecture design.

### SR-002 — Design

- Classification: first design; wording corrections of the requirements. Trigger: SR-001 approved.
- Requirements: intended behavior unchanged, so no renewed approval. AC-003 (which delegator is told), UC-006/REQ-004/AC-005 (the hand-over carries the facts when another message comes first), the two texts shortened as SR-001 allows, data section: nothing stored changes, ASM-001 confirmed.
- Design: `design-spec.md`, Ready. Evidence: E-10 to E-20, prototype E-14.
- Supplements, Product design: none.
- Size/risk: Medium, High (concurrency and lifecycle of running agents, one answer field removed).
- Open: none. Next action: as the handoff rules say.
