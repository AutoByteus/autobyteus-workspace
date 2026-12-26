# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | CRR-001, DEC-006 | N/A | Fail / 81% |

## Revision Entries

### API-REV-001: baseline, one product failure (a Switch after a restart does not reach an Org's agents)

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (CRR-001, source review passed), round 1
- Triggering finding or case IDs: E2E-02
- Related revision IDs: CRR-001; DEC-006 (real Antigravity on a local model behind the fence)
- Why this baseline was recorded: first API/E2E validation of autobyteus-959
- Coverage decisions or durable test paths changed (under `autobyteus-server-ts/tests/`): `e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts` (E2E-03 to 05), `…-org-units.e2e.test.ts` (E2E-01), `…-restart-built-server.e2e.test.ts` (E2E-02, red on the product), `e2e/helpers/runtime-accounts-e2e-node.ts`
- Cases added: REP-01 to REP-08, E2E-01 to E2E-05, J-01 to J-03, J-AGY, J-04 (not run), P-01, UI-01
- Commands, environment, fixture, or broader-validation delta: the four real vendor programs behind a `sandbox-exec` fence with a scripted model; `zh-CN` pages; fresh-clone build

#### Prior Failure Resolution

None.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-006, FU-007), `evidence/API-*`, `evidence/UI-01-*`, `evidence/probes/`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 81%
- New or remaining failure IDs: E2E-02 (AC-006, REQ-005)
- Recommended owner: Solution Designer (`Design Impact`, preliminary)
- Remaining risks, blocked evidence, or untested scope: a vendor's treatment of a second real account; macOS signing, Server Docker, Android and other operating systems not built; J-04 not run
