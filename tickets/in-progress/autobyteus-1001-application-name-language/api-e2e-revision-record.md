# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-003, ARCH-REV-003, IR-002, CRR-002 | N/A | Pass / 96% |
| API-REV-002 | `/code_reviewer`, `api-e2e-test-review-report.md`, test-review round 1 | CRR-003 | Pass / 96% | Pass / 96% |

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

### API-REV-002 — Two desktop checks that claimed more than they checked

- Triggering role, report path, and round: `/code_reviewer`, `api-e2e-test-review-report.md`, test-review round 1: `Fail`, `Local Fix`, owned by API/E2E.
- Triggering finding or case IDs: TR-001 (NL-06, NL-07), TR-002 (NL-14).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: CRR-003.
- Why this baseline or coverage/execution revision was recorded: both findings are valid. NL-06 and NL-07 searched `Garden`, which also matches the sample application's package ID, so they would have passed with the search by the manifest's name broken. NL-14 recorded the run list with the ordinary folder closed, so it would have passed if the removed application's run had disappeared.
- Coverage decisions or durable test paths changed: `autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs` only. NL-06 and NL-07 search `花园` and `Garden Planner`, each from the full list. NL-14 notes the application's folder before the removal and requires the run `count the stripes` in it afterwards, as an ordinary folder, with no toast or alert.
- Cases added, changed, removed, or rechecked: NL-06, NL-07, NL-14 changed; CTRL-01 added (control); NL-01 to NL-15 rerun. The other round-1 results stand: no file they exercise changed.
- Commands, environment, fixture, or broader-validation delta: a new fresh clone of `afb0fb37ef` (since `b0404a0b01` only the round-1 test files and ticket documents changed, no product source), `test:integration:prepare`, `nuxt prepare`, then `pnpm -C autobyteus-web test:e2e:application-name-language`.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| TR-001 | `Local Fix` (API/E2E) | Resolved. Both pages are searched for `花园` and for `Garden Planner`, each from the full list. Run 11 finds the agent and the team with both. With the manifest's name taken out of both searches (CTRL-01), NL-06 and NL-07 fail at `Garden Planner` while `花园` still finds them | NL-06, NL-07, CTRL-01 |
| TR-002 | `Local Fix` (API/E2E) | Resolved. After the removal the run `count the stripes` is asserted in the same folder, now listed as `workspace` without the application tile; no toast or alert | NL-14 |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (round 2 plan), `api-e2e-execution-coverage-report.md` (round 2, NL rows, CTRL-01, result), `api-e2e-test-progress.md`, `evidence/NL-*`, `evidence/CTRL-01-*`.
- Prior result and confidence (`N/A` for `API-REV-001`): Pass, 96% (API-REV-001).
- Current result and confidence: Pass, 96%.
- New or remaining failure IDs: None. The corrected search passes, so there is no product defect behind TR-001.
- Recommended owner: `/code_reviewer` (test-code review of the corrected probe).
- Remaining risks, blocked evidence, or untested scope: unchanged from API-REV-001.

