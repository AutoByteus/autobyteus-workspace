# API/E2E Revision Record — autobyteus-782

Do not push this folder before the fix is on `personal`: the repository is public.

The history. The plan is `api-e2e-coverage-investigation.md`; the record and result is `api-e2e-execution-coverage-report.md`.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-004 (SR-005 adds DEC-008), ARCH-REV-004, IR-002, CRR-002 | N/A | `Fail` / 93% |
| API-REV-002 | `code_reviewer`, `code-review-report.md` CRR-004, round 2 | SR-006 (DEC-009), ARCH-REV-005, IR-003, CRR-003, CRR-004 | `Fail` / 93% | `Pass` / 95% |

## Revision Entries

### API-REV-001 — Baseline: Linux, Docker node, phone screens, release builds

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (`Pass`, CRR-002), round 1
- Triggering finding or case IDs: none
- Related revision IDs: SR-004, SR-005, ARCH-REV-004, IR-002, CRR-002
- Why recorded: first completed validation result
- Coverage decisions or durable test paths changed: `autobyteus-server-ts/tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts` (two cases: NAS-96 data folder, QR-001 node log); `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (PH-01)
- Cases added: API-01 to API-10, API-12, API-13, API-14, R-01 (API-11, the WSL node, not run: DEC-008)
- Commands, environment, fixture, or broader-validation delta: fresh-start Linux server build and desktop macOS arm64 build from a clean clone; server tests on Linux; the gated Docker suite; a phone journey on a Docker node; live-model probe cases through the test vault

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution coverage report, test progress log (all new)
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail` / 93%
- New or remaining failure IDs: API-13 (AC-006, QR-001: the node's request log records the path of a refused file request)
- Follow-ups added: FU-782-06 (urgent)
- Recommended owner: `implementation_engineer` (preliminary `Local Fix`; failure-origin review to confirm)
- Remaining risks, blocked evidence, or untested scope: a running WSL node (accepted, DEC-008), Linux x64, Windows desktop node, Intel Mac, the Android app, node desktop `Control` mode

### API-REV-002 — The log case against SR-006

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (`Pass`, CRR-004), round 2
- Triggering finding or case IDs: API-13 (CR-003: `Requirement Gap`; SR-006, DEC-009)
- Related revision IDs: SR-006, ARCH-REV-005, IR-003, CRR-003, CRR-004
- Why recorded: the requirement's words changed; the case was adjusted and rerun
- Coverage decisions or durable test paths changed: `phone-closed-system-files-docker.e2e.test.ts`, case QR-001: content in no log line, path in no line but the request log's; adds `folderChildren` and `searchFiles` to the refused ways, and a control that a warning of the node is seen
- Cases added, changed, removed, or rechecked: API-13 changed and rechecked; API-03, API-04 (same suite) and API-12 rechecked; all others stand from round 1 (no source change)
- Commands, environment, fixture, or broader-validation delta: server package rebuilt from `c59f07026c`; the gated Docker suite; two faulty copies of the package (refusal logs the path; the content), each caught by its own check

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-13 (AC-006, QR-001; AC-007 through it) | preliminary `Local Fix`; review: `Requirement Gap` (CRR-003) | QR-001 and AC-006 made exact (SR-006, DEC-009): the request log's line stays; no code change | API-13 |

My preliminary `Local Fix` was wrong in owner: the approved words conflicted with the earlier rule of autobyteus-436, which I had not compared.

- Canonical artifacts and sections updated: investigation (round 2), execution coverage report, test progress log
- Prior result and confidence: `Fail` / 93%
- Current result and confidence: `Pass` / 95%
- New or remaining failure IDs: none
- Recommended owner: `code_reviewer` (test-code review)
- Remaining risks, blocked evidence, or untested scope: as API-REV-001
