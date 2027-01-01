# API/E2E revision record — phone-fold-composer-836

## Revision index
|ID|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|Implementation Engineer, implementation-handoff.md round 1|SR-009/010/011/012, IR-001; architecture review, CRR and DR N/A|N/A|Pass 95%|
|API-REV-002|Implementation Engineer, implementation-handoff.md round 2|SR-013, IR-002; ARCH-REV and CRR N/A|API-REV-001 Pass 95%, DR-001 beta.6|Pass 95%|

## API-REV-001 — phone run folding
Baseline for January only. Reused IMP-01–04 and IMP-07/08 (R1/R2); completed others OTH, production BUILD, paired mobile-shell MSP-836-1…5, GATE. Added autobyteus-web/tests/e2e/phone/mobile-composer-fold-cases.mjs and registered it in mobile-shell-probe.mjs (4fdab77827). Corrected only MSP-836-5's reading-position wait in 27fb8d640a and reran only that case. No product changes or unresolved failures. Prior failures: none.

See api-e2e-coverage-investigation.md (group decisions and DEC-011), api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof, scores, cleanup). Direct Medium / Low → Delivery Engineer. Component-only skill state (no phone entry, DEC-011); physical iPhone remains founder's check DEC-007. Delivery handles one beta and Solution Designer supplies version and steps per AC-018/019.

## API-REV-002 — one tap while typing
Founder correction DEC-012 after v1.5.24-beta.6, not a prior failure. Replaced only two-tap evidence, no unresolved finding IDs. Production 40bb835e09 on personal d8564b8bde; validated daacd60c3e. Reused IMP-09…14 and unaffected first-round checks as recorded in api-e2e-coverage-investigation.md. Independently checked device measurements (OBS), reran MSP-836-1…5 on paired production (C) and project gates; evidence e163dc2788 plus final GATE.log. Invalid scratch iOS AX comparison resolved by identical rendered pairs and unchanged relative distance; corrected TextView locator retest passed. No design return. No additional durable edits; IR-002 updated the phone fold spec. See api-e2e-execution-coverage-report.md, API-REV-002 Cases and Acceptance-Criteria Proof.

Pass 95%, broader Required and completed. Small / Low direct to Delivery, review Not Required — direct low-risk route. DEC-007 founder physical iPhone and DEC-011 component-only skill tag unchanged. REQ-REL-002 one new qualifying beta, AC-018/019.
