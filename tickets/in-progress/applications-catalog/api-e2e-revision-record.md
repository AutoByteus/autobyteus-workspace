# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-003 (Pass), round 1 | CRR-003; IR-004; SR-005/SR-006; ARCH-REV-004 | N/A | Fail (one finding, F-1) / 94% |

## Revision Entries

### API-REV-001 — Baseline: signed applications listing validated on a built node, a browser, a fresh-start build and the real desktop

- Triggering role, report path, and round: Code Reviewer; `code-review-report.md` (CRR-003, Pass; Large, High risk); round 1.
- Triggering finding or case IDs: the review's four residuals: no real signed listing before OA-002 (REL-01, KEY-01); a phone credential on every listing and package operation and on the upload against a real node (API-46-10, BRW-03); FU-004/FU-005/FU-007 pre-existing (BASE-01); `origin/personal` 173 commits ahead (delivery's merge).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-005, SR-006, ARCH-REV-004, IR-004 (implementation head `2dc8260453`), CRR-003.
- Why this baseline was recorded: first validation round of the change.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/applications/application-listing-lifecycle.e2e.test.ts` (API-46-10…19), `…/helpers/listing-harness.ts` (shared harness), `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` (EXT-01); updated `application-listing.e2e.test.ts` (shared harness) and `autobyteus-web/tests/e2e/application-listing-probe.mjs` (BRW-01…04); `TESTING.md` (one bullet). Nothing removed.
- Cases added, changed, removed, or rechecked: see the report's Cases table. Added during execution: API-46-18, API-46-19, EXT-02, KEY-01, MUT-01; changed: WEB-02 (Reused), UPG-01 (merged into API-46-19), EXT-01 (dev-catalog approach); left for the next round: DSK-02.
- Commands, environment, fixture, or broader-validation delta: Linux arm64 root container, Node 22.23.5; clean-environment server suites; web probe on Chromium 156; the generated `build-linux-arm64` job in a fresh clone; the real Electron build run as UID 20391 on its own display; probes `api-release-emulation.mjs`, `api-post-release-check.mjs`, `api-desktop-probe.mjs`.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation (Planned Cases, Durable Coverage To Add, Investigation Updates During Execution); execution coverage report (all sections); progress log; evidence folder `API-*`.
- Prior result and confidence: N/A
- Current result and confidence: `Fail`; final confidence 94% (post-repository 91%)
- New or remaining failure IDs: F-1 (BRW-01a)
- Recommended owner: F-1 preliminary `Design Impact` (Solution Designer for the action map, then Implementation Engineer); failure-origin review by the Code Reviewer
- Remaining risks, blocked evidence, or untested scope: the real signed listing until OA-002 (delivery runs `probes/api-post-release-check.mjs`); DSK-02 (a window bound to another node); the Secret Gate (no gitleaks here); macOS, Windows, x64 and Docker; the two host-limited steps of the release job.
