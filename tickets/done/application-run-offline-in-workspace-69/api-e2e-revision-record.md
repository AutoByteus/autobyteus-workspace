# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer, `implementation-handoff.md` / round 1 | SR-001, SR-002, IR-001 | N/A | `Pass` / 96% |

## Revision Entries

### API-REV-001 — Open runs the list does not hold: journeys on a real node

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, round 1; the Solution Designer asked on 2026-12-25 to continue it
- Triggering finding or case IDs: none (first validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-002 (design), IR-001
- Why this baseline or coverage/execution revision was recorded: baseline
- Coverage decisions or durable test paths changed: added `autobyteus-web/tests/e2e/run-history/unlisted-open-run-probe.mjs` (`test:e2e:unlisted-open-run`); query `stopProbeBinding` in `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs`
- Cases added, changed, removed, or rechecked: API-01 to 04 (reused), UOR-001 to 006, API-10, API-11, API-13 to 16
- Commands, environment, fixture, or broader-validation delta: browser journeys on a probe-owned built node with the fixture application and the scripted agent runtime; production phone bundle; two server E2E files

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-005), `probes/app-run-status-outage.mjs`, `evidence/`
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none
- Recommended owner: Delivery Engineer
- Remaining risks, blocked evidence, or untested scope: after a lost connection an unlisted run can show its last status for up to 30 s once the node is back; packaged desktop app and a real provider runtime not run; FU-005 outside this ticket
