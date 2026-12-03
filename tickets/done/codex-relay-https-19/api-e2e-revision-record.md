# API/E2E Revision Record: autobyteus-19 (codex-relay-https-19)

The latest [coverage investigation](api-e2e-coverage-investigation.md) and [execution coverage report](api-e2e-execution-coverage-report.md) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 (continued 2026-12-03 at the user's request) | SR-002..SR-005, ARCH-REV-001, IR-001, CRR-001, DEC-006, DEC-007 | N/A | Pass / 95.3% |
| API-REV-002 | Code Reviewer, `api-e2e-test-review-report.md` (CRR-003), round 2: rerun of the gated suite on the merged state after delivery's DR-001 Local Fix | DR-001, IR-002, CRR-002, CRR-003 | Pass / 95.3% | Pass / 95.3% |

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

### API-REV-002 — Gated suite rerun on the merged state (DR-001)

- Triggering role, report path, and round: `/code_reviewer`, [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (CRR-003 Pass), round 2
- Triggering finding or case IDs: delivery's DR-001 (the base's autobyteus-623 change to `test-support/live-e2e/test-runtime-bootstrap` broke the suite's compile); IR-002 `1435d16b90` fixed it; delivery's rerun plan asks for one run of CRD-01..06 on the merged state
- Related revision IDs: DR-001, IR-002, CRR-002, CRR-003
- Why this revision was recorded: a new result on new code (merge `bc23191b1a` of `origin/personal` @ `8e1609ec00` + IR-002)
- Coverage decisions or durable test paths changed: none by API/E2E (IR-002 changed three lines of the suite, reviewed in CRR-003)
- Cases added, changed, removed, or rechecked: API-08..10, API-12, CRD-06 rerun together (r5, all cases, no `-t`); API-01 and API-13 reused from IMP-09 and IMP-10 on `1435d16b90`; API-02..07 stand under delivery's rerun plan; API-11 `Not Tested` (DEC-007)
- Commands, environment, fixture, or broader-validation delta: ENV-3. The relay node was rebuilt from `1435d16b90`. Image `autobyteus-server:api19-1435d16b90` = `beta` with the server package built from `1435d16b90` and this worktree's `entrypoint.sh` and `starter/*.mjs` (the base's only Docker changes: `DB_TYPE` removed; system level 2 on both). The relay node's database is now inside its data root. Evidence `evidence/API-08-12-live-r5/`, `evidence/API-08-12-live-r5.log`

#### Prior Failure Resolution

None (round 1 passed; no prior failures).

- Canonical artifacts and sections updated: coverage investigation (meta, round-2 plan, decision), execution report (round, ENV-3, cases, scorecard note, cleanup, result), test progress log
- Prior result and confidence: Pass, 95.3%
- Current result and confidence: Pass, 95.3%
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` for proportional test-code review (no API/E2E test change this round)
- Remaining risks, blocked evidence, or untested scope: unchanged from API-REV-001 (AC-005 live answers DEC-007/FU-002; R-1; R-2; ChatGPT quota). Cleanup: r5's container, volumes, relay data root, temp homes and forwarder removed by the suite; the two test images and `/tmp/api19` removed
