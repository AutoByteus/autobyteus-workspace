# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | CRR-001, DEC-006 | N/A | Fail / 81% |
| API-REV-002 | `code_reviewer`, `code-review-report.md`, round 3 | SR-005, SR-006, IR-002, CRR-003, DEC-006 | Fail / 81% | Pass / 95% |

## Revision Entries

### API-REV-001: baseline, one product failure (a Switch after a restart does not reach an Org's agents)

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (CRR-001, source review passed), round 1
- Triggering finding or case IDs: E2E-02
- Related revision IDs: CRR-001; DEC-006 (real Antigravity on a local model behind the fence)
- Why this baseline was recorded: first API/E2E validation of autobyteus-959
- Coverage decisions or durable test paths changed (under `autobyteus-server-ts/tests/`): `e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts` (E2E-03 to 05), `…-org-units.e2e.test.ts` (E2E-01), `…-restart-built-server.e2e.test.ts` (E2E-02, red on the product), `e2e/helpers/runtime-accounts-e2e-node.ts`
- Cases added: REP-01 to REP-09, E2E-01 to E2E-05, J-01 to J-03, J-AGY, J-04 (not run), P-01, UI-01
- Commands, environment, fixture, or broader-validation delta: the four real vendor programs behind a `sandbox-exec` fence with a scripted model; `zh-CN` pages; fresh-clone build

#### Prior Failure Resolution

None.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-006, FU-007), `evidence/API-*`, `evidence/UI-01-*`, `evidence/probes/`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 81%
- New or remaining failure IDs: E2E-02 (AC-006, REQ-005)
- Recommended owner: Solution Designer (`Design Impact`, preliminary)
- Remaining risks, blocked evidence, or untested scope: a vendor's treatment of a second real account; macOS signing, Server Docker, Android and other operating systems not built; J-04 not run

### API-REV-002: the Org restart failure is fixed; a person's Stop holds at a Switch

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (CRR-003, source review of `IR-002` passed), round 2
- Triggering finding or case IDs: E2E-02 (round 1's failure)
- Related revision IDs: SR-005, SR-006, IR-002, CRR-003
- Why this entry was recorded: second API/E2E validation, of `7ffed03cd9`
- Coverage decisions or durable test paths changed: `autobyteus-server-ts/tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts` (E2E-07, E2E-08; commits `b0c36e2194`, `423eda03e4`)
- Cases added: E2E-06 to E2E-08, UI-02, REP-10, REP-11, REP-15, REP-16; run again: E2E-01 to E2E-05, REP-05, REP-06, REP-08, REP-09
- Commands, environment, fixture, or broader-validation delta: a desktop page journey with the settings' Stop, a server restart and a Switch (temporary case, copy in `evidence/probes/`); the committed desktop and phone probes. The real-program journeys, the `zh-CN` pages and the fresh-start build of round 1 are reused

#### Prior Failure Resolution

| Case | Round 1 | Round 2 |
| --- | --- | --- |
| E2E-02 (AC-006, REQ-005) | `Fail`: after a restart, a Switch did not continue an Org's Agent or its Team's Agent | `Pass`: both continue once and their Org is open (`evidence/API-R2-account-suites.log`); seen in the page (`evidence/UI-02-kept-org-shows-its-work.png`) |

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-008), `evidence/API-R2-*`, `evidence/UI-02-*`, `evidence/probes/`
- Prior result and confidence: `Fail`, 81%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none in this ticket
- Recommended owner: `N/A`; proportional test-code review by `code_reviewer`
- Remaining risks, blocked evidence, or untested scope: a vendor's treatment of a second real account (only the user's next real switch shows it); a Team or Org stopped by an earlier version has no Stop note (accepted by the design); J-04 not run

