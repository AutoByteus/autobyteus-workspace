# API/E2E Revision Record: token-area-per-provider (autobyteus-687)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, round 2 | SR-022, ARCH-REV-003, IR-002, CRR-002 | N/A | Fail, 84% |
| API-REV-002 | Code reviewer, `code-review-report.md`, round 4 | SR-023, ARCH-REV-004, IR-003, CRR-003, CRR-004 | Fail, 84% | Pass, 95% |
| API-REV-003 | Delivery engineer, `release-deployment-report.md`, failed check before the tag | DEC-031 | Pass, 95% | Pass, 95% |

## Revision Entries

### API-REV-001 — Baseline: all planned cases run, two findings on usage without a price

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 2 (pass)
- Triggering finding or case IDs: the review's open points 1 (sort by Est. cost in a running app) and 2 (server start and stop files); both pass
- Related revision IDs: SR-022, ARCH-REV-003, IR-002, CRR-002
- Why this baseline was recorded: first completed validation round
- Coverage decisions or durable test paths changed: added `run-usage-notice-and-keys.e2e.test.ts`; updated `collaboration-root-harness.ts`, `token-statistics-seed.mjs`, `token-statistics-ui-probe.mjs`
- Cases: API-01 to 03 reused; API-10 to 14, 20 to 23, 40 run; API-15 and 16 planned for the next round
- Commands, environment, fixture, or broader-validation delta: N/A, baseline

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log (all new)
- Prior result and confidence: `N/A`
- Current result and confidence: Fail, 84%
- New or remaining failure IDs: API-F-001 (`Local Fix`), API-F-002 (`Design Impact`)
- Recommended owner: implementation engineer for API-F-001, Solution Designer for API-F-002, after failure-origin review
- Remaining risks, blocked evidence, or untested scope: live suites with paid models and real programs need the founder's approval; AC-013 is his own check; signing and other platforms are the release pipeline's

### API-REV-002 — Both findings are resolved, proven on data of the released app

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 4 (pass)
- Triggering finding or case IDs: API-F-001, API-F-002; API-15, API-16, API-20
- Related revision IDs: SR-023, ARCH-REV-004, IR-003, CRR-003 (failure origin), CRR-004
- Why this revision was recorded: rerun after the correction
- Coverage decisions or durable test paths changed: none by me. API-15 and API-16 are covered by tests that came with the fix
- Cases: API-20 run again first; API-24 added (earlier usage whose count nobody knows, DEC-030); API-11 to 16 and 40 run; API-01 to 03 reused; API-10, 21 to 23 kept from round 1
- Commands, environment, fixture, or broader-validation delta: new earlier data, with runs whose model was changed in the released app; tested `5233050c71`

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-20, API-F-001 | `Local Fix` | The remark stands under every amount for a part of the tokens | API-15, API-20, API-24 |
| API-20, API-F-002 | `Design Impact` | A run's row keeps its count; every number equals the stored records | API-16, API-20 |

- Canonical artifacts and sections updated: investigation (round 2 plan, cases, reality check of API-24), execution coverage report (all), progress log
- Prior result and confidence: Fail, 84%
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: live suites with paid models and real programs need the founder's approval; AC-013 is his own check; `origin/personal` is not merged; signing and other platforms are the release pipeline's

### API-REV-003 — Outdated tests for the calls of Grok 2.x and for the usage event are corrected

- Triggering role, report path, and round: delivery engineer, `release-deployment-report.md`; `evidence/delivery/release-smoke-failure.txt`
- Triggering finding or case IDs: 21 failed tests of `grok-build-real-versions.e2e.test.ts` on `5aba31aaea`
- Related upstream revision IDs: DEC-031; REQ-030, AC-028
- Why this revision was recorded: `Local Fix` in API/E2E's own tests; the beta waits for it
- Coverage decisions or durable test paths changed: eleven test files, `8e4290d804`; list in the report. Rounds 1 and 2 said that all unrun live suites need the founder's approval; now decided file by file
- Cases: API-41 to API-43 added. All others kept from round 2; delivery ran them again after its merge as its plan says
- Commands, environment, fixture, or broader-validation delta: real Grok 1.0.116 and 2.0.25 and `dsh` with stand-in models, on the merged code

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| Delivery's release smoke, step `grok-versions` | `Local Fix` (tests) | Tests want the count that Grok names; a wrong count fails | API-41 |

- Canonical artifacts and sections updated: investigation ("Round 3", planned cases, two rows of the inventories), execution coverage report, progress log, `follow-ups.md` (FU-006)
- Prior result and confidence: Pass, 95%
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: six corrected live suites need an account or a paid key; the signed-in Grok check is delivery's; AC-013 is the founder's
