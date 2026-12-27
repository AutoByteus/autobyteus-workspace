# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, API/E2E round 1 | SR-008, ARCH-REV-003, IR-003, CRR-002 | N/A | Fail / 84% |
| API-REV-002 | Code reviewer, `code-review-report.md`, API/E2E round 2 | SR-009, ARCH-REV-004, IR-004, CRR-003, CRR-004 | Fail / 84% | Pass / 94% |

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

### API-REV-002 — round 2 after the narrowed AC-003 and the corrected documents

- Triggering role, report path, and round: Code reviewer, `code-review-report.md` (round 4, Pass), API/E2E round 2.
- Triggering finding or case IDs: API-07, API-08, API-13 (decide again); CRR-003 CR-003, CR-004.
- Related revision IDs: SR-009 (DEC-005), ARCH-REV-004, IR-004, CRR-003, CRR-004.
- Why recorded: completed result.
- Coverage decisions or durable test paths changed: none by API/E2E. The implementation's
  `claude-moved-application-run-resume.integration.test.ts` is judged `Still Valid` and takes the place of the durable
  case round 1 left waiting.
- Cases added, changed, removed, or rechecked: added API-15 (Claude Code's own compaction ends the accepted limit),
  API-16 (the new integration test), API-17 (first start quit or force-killed mid-move). Decided again: API-07, API-08,
  API-13. Reused: API-01 to API-06, API-09 to API-12, API-14 (no product source changed since `2a1320d736`; the runtime
  programs have the same versions).
- Commands, environment, fixture, or broader-validation delta: v1.5.21 rebuilt from `git archive`; two temporary probes,
  one of them with 17 minutes of real waiting.

#### Prior Failure Resolution

| Case | Round 1 | Round 2 | What Changed |
| --- | --- | --- | --- |
| API-07 (AC-003) | Fail: a resumed Claude Code conversation was told the platform's folders (`Design Impact`) | Pass | SR-009 narrowed REQ-003 and AC-003 to what AutoByteus composes and passes, and accepts what the runtime then tells the model. No code change. The same observation now falls under "Accepted"; its stated end was shown by API-15 |
| API-13 (AC-013) | Fail: `agent_tools.md` said search covers every agent and run (`Local Fix`) | Pass | `agent_tools.md` and `collaboration_model.md` corrected; no other unscoped claim found |

- Canonical artifacts and sections updated: coverage investigation (round 2 section, API-15 to API-17), execution
  coverage report (round 2), this record, test progress log, `follow-ups.md` (FU-009), `evidence/`.
- Prior result and confidence: `Fail`, 84%.
- Current result and confidence: `Pass`, 94% (post-repository 86%).
- New or remaining failure IDs: none.
- Recommended owner: none; proportional test-code review of round 1's five test files.
- Remaining risks, blocked evidence, or untested scope: no run on a Windows PC; linux/amd64 and the server image's
  runtime stage not built; Claude Code's handling of instructions proven for 2.1.358 only; the upgrade suites run only
  with a built released app; FU-008, FU-009.
- Cleanup of this run: probes removed from `tests/` (copies in `evidence/probes/`); each probe removed its own data; the
  rebuilt release and the run scripts removed after the evidence was committed. No container, image or desktop instance
  was created.
