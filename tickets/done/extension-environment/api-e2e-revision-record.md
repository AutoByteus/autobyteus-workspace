# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 | SR-003, ARCH-REV-002, IR-001, CRR-001 | N/A | `Pass` / 95.7% |

## Revision Entries

### API-REV-001 — Baseline: real desktops, session switch, release build and Windows archive

- Triggering role, report path, and round: Code Reviewer (`code-review-report.md`), round 1, source review `Pass`.
- Triggering finding or case IDs: none; the two open review findings (CR-001, CR-002) are wording only and needed no validation.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-003, ARCH-REV-002, IR-001, CRR-001.
- Why this baseline or coverage/execution revision was recorded: first completed validation result.
- Coverage decisions or durable test paths changed:
  - `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts`: EXT-01i added (an installed extension after signing in to another desktop, and with none, on a built node).
  - `autobyteus-server-ts/tests/unit/application-platform/application-required-extension-service.test.ts`: another desktop reads "not available" in an application's required-extension status.
- Cases added, changed, removed, or rechecked: API-01 to API-11, WEB-01, FRESH-01, WSL-01, DESK-01 to DESK-04. API-01 to API-06 reuse implementation checks.
- Commands, environment, fixture, or broader-validation delta: host runs under `env -i`; the release job's steps in `ubuntu:22.04` on a fresh clone; a disposable QEMU/KVM Ubuntu 26.04 desktop with GNOME and Plasma for the packaged app and the Windows archive step; test-signed catalog through the developer override.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`, 95.7% (85% after repository cases).
- New or remaining failure IDs: none.
- Recommended owner: `/code_reviewer` for proportional test-code review.
- Remaining risks, blocked evidence, or untested scope: AC-012 (after release, Delivery); the Windows app itself; the two build-only GitHub runs (need a pushed branch, Delivery).
