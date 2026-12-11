# API/E2E Revision Record — autobyteus-774

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md` CRR-001 Pass, round 1 | SR-006 (requirements SR-004), ARCH-REV-002, IR-001, CRR-001 | N/A | Fail / 65% |
| API-REV-002 | `code_reviewer`, `code-review-report.md` CRR-003 Pass, round 2 | SR-008, SR-009, ARCH-REV-004, IR-002, CRR-003, IR-003 | Fail / 65% | Pass / 96% |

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

### API-REV-002 — Round 2: AF-API-01 resolved; every planned case run; two UI findings fixed in IR-003

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (CRR-003, Targeted Delta Review, 10/10), round 2
- Triggering finding or case IDs: AF-API-01 (round 1) fixed as CR-005; the reviewer asked for API-06, the Next Round cases and one real run of Antigravity/Grok readiness
- Related revision IDs: SR-008, SR-009, ARCH-REV-004, IR-002, CRR-003; IR-003 (F-1, F-2 found in this round)
- Why recorded: second validation result
- Coverage decisions or durable test paths changed: LS-06 in `application-launch-settings.e2e.test.ts`; `standalone-application-configuration.e2e.test.ts` host env; S05 and first-run fixes in `application-setup-without-default-runtime-probe.mjs`; first-run fixes and product-finding recording in `application-listing-probe.mjs`; `standalone-agent-error-stop-probe.mjs` and `application-links-desktop-probe.mjs` made true again for the always-on feed and the all-slots readiness check
- Cases: API-R01 Reused; API-04, API-06, API-01, API-02 (on IR-003), API-03, API-05 (in scope), API-07, API-08 (FU-752-04 substitute), API-09, API-10 Pass
- Commands, environment, fixture delta: as round 1 (QR-003) plus scripted `agy`/`grok`; base clone `f527ea0a18` for API-05; fresh clones with `CI=true` for API-07/08
- Process: the founder asked that a product failure not end the round, and that the two UI findings go straight to `implementation_engineer` with no duplicate testing afterwards: only API-02 was rerun on IR-003

#### Prior Failure Resolution

| Prior Failure | Resolution | Evidence |
| --- | --- | --- |
| AF-API-01 (six server E2E files: launches of apps on Antigravity refused, `unsupported`) | Resolved by CR-005 (`030d00ebc7`): Antigravity/Grok read through the sign-in reader. The six files pass; one needed a fixture fix (the standalone host ran the real `agy` in an empty HOME) | `API-06/narrow-six-r2.log`, `API-06/standalone-fixed-r2.log`, `API-06/whole-server-e2e-r2.log`; LS-06; S05 |

- Canonical artifacts updated: coverage investigation (round 2), execution coverage report, test progress log, follow-ups.md (FU-005, FU-006), `evidence/api-e2e/` (round-2 files)
- Prior result and confidence: Fail, 65%
- Current result and confidence: Pass, 96%
- New or remaining failure IDs: F-1, F-2 (found and fixed this round, IR-003); none open
- Recommended owner: `code_reviewer` (test-code review)
- Remaining risks, blocked evidence, or untested scope: HL-03+ headless (FU-006); six earlier-failing probes (FU-005); signing/notarization; real Antigravity/Grok accounts

