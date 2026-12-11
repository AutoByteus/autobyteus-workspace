# API/E2E Revision Record — autobyteus-774

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md` CRR-001 Pass, round 1 | SR-006 (requirements SR-004), ARCH-REV-002, IR-001, CRR-001 | N/A | Fail / 65% |

## Revision Entries

### API-REV-001 — Baseline: launch settings E2E added; whole server E2E fails on readiness of every slot

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (CRR-001, Full Review, 9.8/10), round 1
- Triggering finding or case IDs: API-06 Fail (AF-API-01)
- Related revision IDs: SR-006, ARCH-REV-002, IR-001, CRR-001
- Why recorded: first validation result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/applications/application-launch-settings.e2e.test.ts`; rewrote `autobyteus-web/tests/e2e/application-listing-probe.mjs` and `application-setup-without-default-runtime-probe.mjs`; updated `projects-feature-probe.mjs`
- Cases: API-R01 (Reused), API-04 Pass, API-06 Fail, API-09 Pass, API-10 Pass; API-01, API-02, API-03, API-05, API-07, API-08 Next Round
- Commands, environment, fixture delta: every command under `env -i` with its own HOME (QR-003); API-04 on the scripted Codex app-server

#### Prior Failure Resolution

None

- Canonical artifacts updated: coverage investigation (planned cases API-03/API-04, AF-API-01), execution coverage report, test progress log, `evidence/api-e2e/`
- Prior result and confidence: N/A
- Current result and confidence: Fail, 65%
- New or remaining failure IDs: AF-API-01 (six server E2E files: launches of apps on Antigravity refused, `Credential readiness is unsupported for model runtime 'antigravity_cli'`)
- Recommended owner: failure-origin review (`code_reviewer`); preliminary `Design Impact`
- Remaining risks, blocked evidence, or untested scope: the browser journeys (API-01, API-02, API-03, API-05) and the fresh-start builds (API-07, API-08) wait for the fix
