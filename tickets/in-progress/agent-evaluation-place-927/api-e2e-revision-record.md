# API/E2E Revision Record

autobyteus-927 part 1: the tools `start_evaluation_instance` and `stop_evaluation_instance`.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code review / `code-review-report.md` / round 1 | SR-047, SR-049, SR-050, ARCH-REV-003, IR-001, CRR-001 | N/A | Fail / 91% |

## Revision Entries

### API-REV-001 — first validation of the two tools

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1 (Pass, 9.9/10).
- Triggering finding or case IDs: AC-012, AC-013, AC-023, AC-025; the reviewer's seven untested areas.
- Related upstream revision IDs: SR-047, SR-049, SR-050 (DEC-037, DEC-038), ARCH-REV-003, IR-001, CRR-001.
- Why this was recorded: baseline.
- Coverage decisions or durable test paths changed: added
  `autobyteus-server-ts/tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` (DUR-01, 4 tests) and
  its folder to the `evaluation-instances` group in `TEST-CATALOG.md`. No test updated or removed.
- Cases added, changed, removed, or rechecked: API-01 to API-22 and DUR-01; API-21 and API-22 added during the run.
- Commands, environment, fixture, or broader-validation delta: built server, built desktop app, arm64 Linux release
  image and WSL layer image; real Claude, Antigravity and Grok sign-ins; invented keys.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution coverage report, test progress log, `follow-ups.md`
  (FU-004).
- Prior result and confidence: `N/A`.
- Current result and confidence: `Fail`, 91%.
- New or remaining failure IDs: API-22 (AC-012): a tested Grok agent's long command output stays in the user's home.
- Recommended owner: Solution Designer (`Design Impact`, preliminary).
- Remaining risks, blocked evidence, or untested scope: a real provider accepting a copied key (DEC-037); Windows app,
  WSL kernel, x64 (DEC-038); a second signed-in Grok or added Claude account (only the user can check); the pre-existing
  force-quit limit (FU-004); CR-001, CR-002, CR-003 open.
