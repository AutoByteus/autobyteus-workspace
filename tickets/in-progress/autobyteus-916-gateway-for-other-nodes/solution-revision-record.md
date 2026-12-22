# Solution Revision Record

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Ready for Approval | UC-001 to UC-005, REQ-001 to REQ-006 | Waiting for Ryan on DEC-001 |
| SR-002 | Requirements | Ryan's answer to SR-001 | N/A | Ready for Approval | Ready for Approval | UC-001, 002; REQ-001, 003, 005; AC-001 to 003; DEC-001, 003 | A sharing switch as in Key Vault; DEC-003 needs Ryan |
| SR-003 | Requirements, Design | Ryan's answer to SR-002 | N/A | Ready for Approval | Approved; design Ready | UC-001 to 004; REQ-001 to 005; AC-001 to 004; DEC-001 to 005 | Show the addresses that already work; no switch |

### SR-001 — Requirements baseline

- Classification: Initial Baseline
- Evidence: EV-1 (works by hand from Docker), EV-2 (two-way use never answers)
- Approval impact: DEC-001 needs Ryan; DEC-002 decided by the Solution Designer
- Design, review and classification: N/A
- Remaining gaps: second-machine proof (AC-002)
- Next action: Ryan's answer, then architecture design

### SR-002 — A sharing switch instead of one-click adding

- Classification: Refinement (user feedback)
- Trigger: Ryan, 2026-12-22: his Linux node in the local network, "enable share", as the Key Vault server
- Intended behavior changed: Yes. One-click adding dropped; the switch, the local-network address and encrypted connections added
- Approval impact: DEC-001 decided by Ryan; DEC-003 (who is let in with the switch on and off) needs him
- Next action: Ryan's yes, then architecture design with an https prototype

### SR-003 — Show the addresses that already work

- Classification: Refinement (user feedback), then architecture design
- Trigger: Ryan, 2026-12-22, third message: show both the local address and the LAN address, because otherwise the user does not know he can use it
- Intended behavior changed: Yes. The switch, encrypted connections and the access question are dropped. IDs are renumbered: SR-002's REQ/AC numbers do not carry over. The two-way loop moves from this ticket to FU-001
- Approval impact: approved by the Solution Designer within Ryan's direction; no `Needs user` decision left
- Design: `design-spec.md`, first version. Small, Low
- Remaining gaps: second-machine proof (AC-002)
- Next action: handoff by the rules
