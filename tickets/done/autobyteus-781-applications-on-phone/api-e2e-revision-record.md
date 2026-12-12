# API/E2E Revision Record — autobyteus-781 Applications on the phone

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md` CRR-002 (Pass), round 1 | SR-014, ARCH-REV-003, IR-001, IR-002, CRR-001, CRR-002 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: phone applications through the bundle, the real node and the real iOS and Android apps

- Triggering role, report path, and round: code reviewer, `code-review-report.md` CRR-002 Pass, round 1 (code `46f2736aba`, documents `7100a85c0d`)
- Triggering finding or case IDs: the reviewer's open items: AC-007 link activation in the real apps, the phone bundle probe, real-node runs with a real application page, the iPad split, `standalone-agent-error-stop-probe.mjs`
- Related revision IDs: SR-014, ARCH-REV-003, IR-001, IR-002, CRR-001, CRR-002
- Why this baseline was recorded: first API/E2E round
- Coverage decisions or durable test paths changed: added `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` (MSP-781-1..8); updated `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` (runs the module, lists the cases, hides page passes); added `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift` (gated real-node UI test). Existing server E2E and web probes Still Valid.
- Cases added, changed, removed, or rechecked: R-01..R-04 (reused IMP checks), API-01, API-02, API-03, MSP-781-1..8 (final MSP-781 r8), API-10, API-11, API-12
- Commands, environment, fixture, or broader-validation delta: isolated nodes only (own HOME, data root, owner credential, scripted AGY runtime, made-up provider values); headless Chrome for the bundle; my own iPhone/iPad simulators and Android AVD with the apps built from this commit; all deleted after the run

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, `follow-ups.md` (FU-781-06), evidence under `evidence/api-e2e/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none (the API-03 MSP-781-8 failure was the case's own timing, fixed and rerun green)
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: Proofline's real dossier and its source links (needs its provider key; Proofline's own code); the revoked phone reaches its pairing screen at its next credential check (FU-781-06, existing path); no Tailscale origin
