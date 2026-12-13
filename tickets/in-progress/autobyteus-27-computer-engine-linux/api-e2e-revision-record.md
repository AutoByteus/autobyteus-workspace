# API/E2E revision record — autobyteus-27 / Mac -800

## Revision Index

| Revision ID | Trigger | Upstream | Prior | Current |
| --- | --- | --- | --- | --- |
| API-REV-001 | CRR-004 → DEC-020/021, DEC-022 single focused reproduction | SR-012/013, SR-015…022, ARCH-REV-005/006, IR-002…004, CRR-002…004; DR N/A | N/A | Fail · 47.1% |

### API-REV-001 — first x64 v4 validation; desktop creation failed

- Trigger: [source review](code-review-report.md) round 4, Medium / High, W 8e3612b0ed and E 92ba78f9c1. Earlier pre-808 evidence was not acceptance. Initial and DEC-019 service stops returned as DI-27-boot within this round; A2 reconciliation preceded the routed changed-build run. No prior completed round or prior failure resolution.
- Coverage: [investigation](api-e2e-coverage-investigation.md), [Cases, Acceptance-Criteria Proof and final result](api-e2e-execution-coverage-report.md), [progress](api-e2e-test-progress.md), [evidence](evidence/API-linux). Reused current scripted and unit checks; added actual Linux path, device and paired grant coverage reaching the real guest; CEL-01 ran without a machine. W suite changes at 83ff948238 plus observed pending Linux SKL logging and unrun SKL-11 edits. No new test-code approval.
- Deltas: API-11c L1 and API-11d L1 installed and stopped; code, commands, thresholds and hash provenance in the report. API-11c L2 failed before desktop readiness. API-11d used an isolated launcher-only response observer after an inert check, same pinned image, no new connectivity request. Lost supervision; pulled stream aborted after safety intervention. All disposable trees removed and known exits accounted; no retry.
- Prior result/confidence N/A. Current **Fail, 47.1%**. F27-IMAGE: unresolved real guest desktop image request, owner pending independent failure-origin review. F27-SUPERVISION: separate interruption, likely validation environment, recommend API/E2E pending review. Existing FU-27-02 separate typecheck failure. Mandatory paired, retained, version swap, node, lifecycle and renderer proof missing. No waiver or unresolved failed assertion treated as passing.
- Route: code reviewer, focused origin only. SD authorizes **existing records/source and review documentation only** under STOP; no new tests, host or guest investigation, product edits, retry or release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
