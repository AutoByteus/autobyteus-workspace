# API/E2E Revision Record — autobyteus-623

The latest coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, CRR-003 + CRR-004 (IR-003 + IR-004, SR-004) | SR-004, ARCH-REV-005, IR-003, IR-004, CRR-003, CRR-004, DEC-007, DEC-010, DEC-012 | N/A | **Pass / 95%** |
| API-REV-002 | Code reviewer, CRR-006 (IR-005: REQ-013, REQ-014) | SR-005, SR-006, IR-005, CRR-005, CRR-006, DEC-012 | Pass / 95% (API-REV-001) | **Pass / 95%** |

### API-REV-001 — a28445e787: Pass

- Baseline round (the earlier SR-002 plan never ran its server cases; superseded by SR-004).
- Reused the implementation's IMP-11…IMP-23; ran AC-001 by a real child run, a polluted representative server set, the bash launcher offline, seven web probes (three pre-existing failures proven on the base: FU-623-04, urgent; one order dependency: FU-623-05), both desktop probes (the isolation probe updated to REQ-004), the Docker image on released data and the Linux container (DEC-007, DEC-012).
- Incident INC-4 during this round: the launcher's `upgrade --all` recreated the founder's three Docker nodes; restored with his OK; the TESTING.md rule (REQ-013) followed.
- REQ-012 Windows half: pending delivery's pre-merge run (DEC-010).

### API-REV-002 — 294ded8254: Pass

- Reused IMP-24…27 (same content, judgeable evidence). Ran: a static trace that every launcher run in the tests enters through `fake_docker_environment` (Pass); TESTING.md against REQ-013/DEC-012 (aligned: no launcher command against the real daemon at all).
- No Docker command (DEC-012). Windows: pending DEC-010.
