# API/E2E Revision Record — autobyteus-736

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002, round 1 | CRR-001/CRR-002, IR-001/IR-002 | N/A | Pass / 94% |

## Revision Entries

### API-REV-001 — Baseline: Your VPN on real WireGuard and OpenVPN with the built server; macOS and Windows route reading

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-002 Pass), round 1
- Triggering finding or case IDs: the design's Verification Intent; the reviewer's scope items 1–5
- Related revision IDs: CRR-001 (CR-001, the LAN rule) and CRR-002; the implementation's IR-001/IR-002
- Why recorded: the first completed API/E2E result
- Coverage decisions or durable test paths changed:
  - `extension-signed-catalog.e2e.test.ts` EXT-01b no longer hard-codes the "newer" contract.
  - `vpn-facts.test.ts` gains the verbatim Windows runner routes.
- Cases: API-00, API-01/01b, API-W00…W12 (+W08b), API-O01…O06, API-03, API-04, API-05, API-06; IMP-03/05/06/07/12/14/15 reused
- Commands, environment, fixture, or broader-validation delta: Docker daemon under DEC-736-04, GitHub `macos-15` and Windows under DEC-736-05/06; harness in `evidence/api-e2e/harness/`

#### Prior Failure Resolution

None.

- Canonical artifacts updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `evidence/api-e2e/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 94%
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` (proportional review of the two test files)
- Remaining risks, blocked evidence, or untested scope:
  - Windows full-tunnel recognition (DEC-736-06);
  - the official macOS WireGuard app (DEC-736-05);
  - a restart during the switch's 60 s wait (accepted residual).
