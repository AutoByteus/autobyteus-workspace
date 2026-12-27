# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, API/E2E round 1 | SR-008, ARCH-REV-003, IR-003, CRR-002 | N/A | Fail / 84% |

## Revision Entries

### API-REV-001 — first validation of application memory in its own folder

- Triggering role, report path, and round: Code reviewer, `code-review-report.md` (round 2, Pass), API/E2E round 1.
- Triggering finding or case IDs: none; first validation. The reviewer asked for received and changed files on data a released build wrote (API-03, API-04).
- Related revision IDs: SR-008, ARCH-REV-003, IR-003, CRR-002.
- Why this baseline was recorded: first completed result.
- Coverage decisions or durable test paths changed (under `autobyteus-server-ts/`):
  - added `tests/e2e/app-data-migrations/application-memory-folders-files.e2e.test.ts`
  - added `tests/e2e/app-data-migrations/application-memory-folders-two-nodes.e2e.test.ts`
  - added `tests/e2e/helpers/tool-calling-model-stand-in.ts`
  - updated `tests/e2e/helpers/built-studio-roots.ts`
  - updated `tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts`
- Cases added, changed, removed, or rechecked: API-01 to API-14 (baseline). API-11 gained steps during the run (show application runs, a team run the user starts and deletes).
- Commands, environment, fixture, or broader-validation delta: baseline; see the execution report's environments and cases.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, this record, test progress log, `evidence/`.
- Prior result and confidence: `N/A`.
- Current result and confidence: `Fail`, 84% (post-repository 86%).
- New or remaining failure IDs: API-07 (AC-003, resumed Claude Code conversation), API-13 (AC-013, one module document sentence).
- Recommended owner: API-07 `Design Impact`, Solution Designer; API-13 `Local Fix`, Implementation Engineer.
- Remaining risks, blocked evidence, or untested scope: a durable case for a resumed Claude conversation waits for the decision (`Next Round`); linux/amd64 and the server image's runtime stage not built; a Windows-native server not run.
- Cleanup of this run: the isolated instance and every process stopped; temporary probes removed from `tests/` (copies in `evidence/probes/`); the run's temporary folder (released build, test data, CLI homes, clones) removed; the Docker images it built removed.
