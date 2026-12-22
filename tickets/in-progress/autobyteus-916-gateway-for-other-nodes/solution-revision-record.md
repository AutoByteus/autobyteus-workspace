# Solution Revision Record

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Ready for Approval | UC-001 to UC-005, REQ-001 to REQ-006 | Waiting for Ryan on DEC-001 |
| SR-002 | Requirements | Ryan's answer to SR-001 | N/A | Ready for Approval | Ready for Approval | UC-001, 002; REQ-001, 003, 005; AC-001 to 003; DEC-001, 003 | A sharing switch as in Key Vault; DEC-003 needs Ryan |
| SR-003 | Requirements, Design | Ryan's answer to SR-002 | N/A | Ready for Approval | Approved; design Ready | UC-001 to 004; REQ-001 to 005; AC-001 to 004; DEC-001 to 005 | Show the addresses that already work; no switch |
| SR-004 | Requirements, Evidence, Design | Ryan: https in this ticket | N/A | Approved | Approved; design Ready | UC-001 to 003; REQ-001, 006; AC-002, 003, 005, 006; DEC-005 to 007 | https between nodes, recognised as in Key Vault; High risk |
| SR-005 | Design | ARCH-REV-001 | AR-001 to AR-006 | Needs Revision | Ready | UC-001 to 003; REQ-001; DEC-005 | All six corrected; Medium, High |
| SR-006 | Requirements | Ryan: a new beta for this ticket | N/A | Approved | Approved | REQ-007, AC-007, DEC-008 | Beta release added; design unchanged |
| SR-007 | Design | CRR-001 | CR-001, CR-002 | Needs Revision | Ready | UC-001, UC-003; REQ-001, REQ-003; AC-004 | The list asks admission; closing does not wait; Medium, High |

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

### SR-004 — https between nodes

- Classification: Requirement change by the user, then evidence and design
- Trigger: Ryan, 2026-12-22: https as in Key Vault, "in this ticket"
- Intended behavior changed: Yes. Addresses for other computers are https; the connecting node checks the certificate. FU-002 withdrawn
- Approval impact: approved by Ryan (his words are in the requirements)
- Evidence: EV-3
- Design: rewritten. The address list moves to the server and reuses Key Vault's. Medium, High (was Small, Low), so architecture review now applies. Implementation was paused; its commit f83a55219e (address rules in the web) is superseded
- Remaining gaps: second-machine proof (AC-002)
- Next action: architecture review

### SR-005 — Corrections from the first architecture review

- Classification: Design Impact
- Trigger: ARCH-REV-001 (`design-review-report.md`), Fail
- Changed: AR-001 the fingerprint gets its own folder. AR-002 the Docker row only on macOS. AR-003 the port comes from the node's own `listen`, so an https window works. AR-004 the fetch rejects with the clear error itself. AR-005 scenario rows. AR-006 walk and contract text. Both suggestions taken (closing order; a test before the move). Added while correcting: no rows for addresses the server does not listen on
- Intended behavior changed: No. DEC-005 already excludes what the gateway refuses; REQ-001 now says where that is for Docker. Ryan is told
- Approval impact: SR-004's approval stands
- Remaining gaps: second-machine proof (AC-002); Docker with the Windows app untested
- Next action: second architecture review, changed parts only

### SR-006 — A new beta version

- Classification: Requirement change by the user
- Trigger: Ryan, 2026-12-22: "for this ticket, we need to release a new beta version"
- Intended behavior changed: No product behavior. The Task's "No release" is replaced
- Approval impact: Ryan's own words
- Design and review: unchanged; ARCH-REV-002 stands. Implementation continues
- Next action: delivery releases the beta after the merge

### SR-007 — Corrections from the first code review

- Classification: Design Impact, with one Local Fix in the same round
- Trigger: CRR-001 (`code-review-report.md`), Fail
- Changed: CR-001 network admission answers whether it accepts a local network, both of its ways included, and the address list asks it. A network listed only in part counts as accepted. CR-002 the pinned connection ends with `destroy()`. Two text corrections: the loopback-only walk, one dependency row
- Intended behavior changed: No. REQ-001 and REQ-003 already say "accepts"; AC-004 now names both ways
- Approval impact: none
- Design case 62 added to `docs/design-cases.md`
- Size and risk: Medium, High, unchanged
- Next action: architecture review of the changed parts, then one implementation round
