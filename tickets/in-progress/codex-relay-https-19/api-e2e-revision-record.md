# API/E2E Revision Record: autobyteus-19 (codex-relay-https-19)

The latest [coverage investigation](api-e2e-coverage-investigation.md) and [execution coverage report](api-e2e-execution-coverage-report.md) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 (continued 2026-12-03 at the user's request) | SR-002..SR-005, ARCH-REV-001, IR-001, CRR-001, DEC-006, DEC-007 | N/A | Pass / 95.3% |

## Revision Entries

### API-REV-001 — Baseline: live DEC-006 (a) pair and a gated Docker-pair suite

- Triggering role, report path, and round: `/code_reviewer`, [code-review-report.md](code-review-report.md), round 1
- Triggering finding or case IDs: none (CRR-001 Pass, no findings); the reviewer handed over AC-001's container side, AC-002 in a product run, and AC-005 live
- Related revision IDs: SR-002 (requirements), SR-003/SR-004 (design), SR-005 (DEC-007), ARCH-REV-001, IR-001, CRR-001
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` (CRD-01..06)
- Cases added, changed, removed, or rechecked: API-01..06 reused (IMP-01..08 on `ccc09d2282`; only `tickets/**` changed since); API-07 web typecheck; API-08..10 and API-12 live on the pair; API-11 `Not Tested` (DEC-007); API-13 architecture tests
- Commands, environment, fixture, or broader-validation delta: the test image `autobyteus-server:api19-766024702f` (published `beta` + branch server package, Codex 0.172.0); relay node = built server reading the user's Codex login read only; docker0 forwarder for the Docker host alias on Linux; C1/C2 set in `.env` (the settings API refuses the `TOKEN`-named settings, FU-003). Suite runs: r1 harness (settings API), r2 environment (ChatGPT plan usage limit, `429` forwarded), r3 two harness faults (`find -xdev` skipped the data volume; native runtime completes a turn after a provider refusal), r4 the two fixed cases plus CRD-06 (CRD-02 and CRD-03 stand from r3; nothing they exercise changed)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation (all), execution report (all), test progress log, `follow-ups.md` (FU-003)
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.3%
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` for proportional test-code review
- Remaining risks, blocked evidence, or untested scope: AC-005 live Claude and Gemini answers (DEC-007, FU-002); R-1 (a later Codex), checked on 0.172 (live) and 0.173 (IMP-05); R-2 (login expiry, refusal proven). Cleanup: the test images and `/tmp/api19` were removed at the end of the round; containers, relay data roots and temp homes were removed by the suite after each run.
