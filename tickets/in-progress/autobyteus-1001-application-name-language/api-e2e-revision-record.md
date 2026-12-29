# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-003, ARCH-REV-003, IR-002, CRR-002 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Translated application names, proven from the manifest to the screens

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`; first API/E2E round, after source review round 2 passed (CRR-002, no open findings).
- Triggering finding or case IDs: none.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-003, ARCH-REV-003, IR-002, CRR-002.
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs` (NL-01 to NL-15) and its script `test:e2e:application-name-language` in `autobyteus-web/package.json`.
  - Added `autobyteus-web/tests/e2e/phone/mobile-applications-1001-cases.mjs` (MSP-1001-1) and registered it in `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs`.
  - No test removed. The existing probes and server suites stay valid.
- Cases added, changed, removed, or rechecked: API-01, REU-01 to REU-05, REPO-01, DOC-01, NL-01 to NL-15, MSP-1001-1, COMP-01, REG-01 to REG-05, GATE-01. NL-14's expectation was corrected after its first run (a removed application's runs are ordinary runs, as on the base). NL-15 was added during execution (QR-001).
- Commands, environment, fixture, or broader-validation delta: broader validation `Required`: the web app and the production phone bundle in Chromium against a built node, the developer CLI, and a stand-in computer engine. Tests ran in a fresh clone of `b0404a0b01`.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-002, FU-003), `evidence/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A.
- Current result and confidence: Pass, 96%.
- New or remaining failure IDs: None.
- Recommended owner: `/code_reviewer` (proportional review of the changed test code).
- Remaining risks, blocked evidence, or untested scope:
  - The Electron window itself was not driven; no shell code shows an application's name.
  - The real computer engine package was not run (stand-in engine, no Docker).
  - Windows, Linux and x64 macOS release builds and the signed pipeline: the release pipeline's own checks.
  - FU-002 (urgent): the existing application listing probe fails on the base commit too.
  - The existing full-screen probe failed once by timeout under heavy load and passed on rerun (REG-01).
  - FU-003: the existing phone case MSP-986-9 missed a tap position once in 4 executions under heavy load; cause not established.
