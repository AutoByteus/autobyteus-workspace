# API/E2E Revision Record — autobyteus-782

Do not push this folder before the fix is on `personal`: the repository is public.

The history. The plan is `api-e2e-coverage-investigation.md`; the record and result is `api-e2e-execution-coverage-report.md`.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-004 (SR-005 adds DEC-008), ARCH-REV-004, IR-002, CRR-002 | N/A | `Fail` / 93% |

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
