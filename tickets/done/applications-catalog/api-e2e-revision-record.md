# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-003 (Pass), round 1 | CRR-003; IR-004; SR-005/SR-006; ARCH-REV-004 | N/A | Fail (one finding, F-1) / 94% |
| API-REV-002 | Code Reviewer, `code-review-report.md` CRR-006 (Pass, implementation review round 6), round 2 | CRR-004 (failure origin of F-1); CR-004 `3cd635773a`, CR-005 `3c29decadd`; IR-005, IR-006 | Fail / 94% (API-REV-001) | Pass / 95% |
| API-REV-003 | Code Reviewer, `code-review-report.md` CRR-008 (Pass, implementation review round 7, DR-001 targeted delta), round 3 | DR-001 (delivery's base refresh `e1434a8883`), IR-007 (`65664eb1c3`); CRR-008 | Pass / 95% (API-REV-002) | Pass / 95% |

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

### API-REV-002 — Round 2: the installed card's Open, regenerated types, a window bound to another node

- Triggering role, report path, and round: Code Reviewer; `code-review-report.md` ("Round 4", "Round 5", "Round 6"; CRR-006, Pass; Large, High risk); round 2. Code head `3c29decadd`; repository head `2886454cfe`.
- Triggering finding or case IDs: F-1 (BRW-01a, round 1: the installed card had no Open), resolved by the implementation's CR-004 (`3cd635773a`: every installed card has Open, `application-open-<listingId>`, to `/applications/<encoded id>`, disabled while the card works or the catalog does not hold the application; `packageId` moved to the catalog fragment) and CR-005 (`3c29decadd`: `generated/graphql.ts` regenerated); the review's requests: BRW-01a with the click step, DSK-02 on the rebuild, every round-1 case the delta reaches, TESTING.md's "GraphQL operations" row.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: IR-005, IR-006, CRR-004, CRR-005, CRR-006.
- Coverage decisions or durable test paths changed: `autobyteus-web/tests/e2e/application-listing-probe.mjs` gains the click step (BRW-01a-enabled, BRW-01a-click) and BRW-05a/b/c (Open after a reload, while the list is unreachable, and on a record-only card); `TESTING.md`: the "GraphQL operations" row names `pnpm -C autobyteus-web codegen:check` and `tests/architecture/web-generated-graphql-current.test.ts`, and the signed-list bullet says how to open a desktop window bound to such a node; ticket probes `probes/api-desktop-probe.mjs` (DSK-02) and `probes/api-second-node.mjs` (new). No server test changed; nothing removed.
- Cases added, changed, removed, or rechecked: added ARCH-01, ARCH-01b, MOB-01, BRW-05a/b/c, and DSK-02 ran; rerun FSB-01, WEB-02, BRW-01a/b, BRW-02…04, BRW-console, DSK-01, GATE-01, DOC-01, WEB-01 (reused from IMP-47 and FSB-01 at the head); RU-05 and RU-06 re-based on IMP-41 and IMP-44 plus reruns; the other round-1 cases are kept because the delta (`git diff --name-only c6b8810bc5 2886454cfe -- . ':!tickets'`) holds no server source, release workflow, script or key.
- Commands, environment, fixture, or broader-validation delta: ENV-4 to ENV-6 (see the report); a second built node with its own signed listing for DSK-02; the web probe's clean-environment run; the generated `build-linux-arm64` job on a fresh clone of `2886454cfe`; the rebuilt app as UID 20391 on its own display.

#### Prior Failure Resolution

| Prior failure ID | Case | Prior classification | Resolution | Proven by |
| --- | --- | --- | --- | --- |
| F-1 | BRW-01a (REQ-001, SCN-001) | `Design Impact`; the failure-origin review (CRR-004) decided an implementation `Local Fix` | the installed card has Open (CR-004) | BRW-01a (`buttons: ["Open","Remove"]`), BRW-01a-enabled, BRW-01a-click (the URL and the setup section change), BRW-05a/b/c, DSK-02d/e/f, WEB-02 |

- Canonical artifacts and sections updated: coverage investigation (Round 2: Delta, Reuse And Planned Cases); execution coverage report (Round, environments, Cases, Acceptance-Criteria Proof, scorecard, broader validation, desktop, durable coverage, cleanup, classification, result); progress log; evidence folders `API-*-r2-*`, `API-BRW-r2-browser-probe/`, `API-DSK-r2-desktop/`, `API-DSK-r2-run1-probe-defects/`.
- Prior result and confidence: `Fail`; 94% (post-repository 91%)
- Current result and confidence: `Pass`; final confidence 95% (post-repository 94%); every category at 95% or above
- New or remaining failure IDs: none
- Recommended owner: not applicable (`Pass`); the proportional test-code review by the Code Reviewer comes next
- Remaining risks, blocked evidence, or untested scope: the real signed listing until OA-002 (delivery runs `probes/api-post-release-check.mjs`); the Secret Gate (no gitleaks here); macOS, Windows, x64 and Docker; the native file dialog; the two host-limited steps of the release job; the 173-commit merge of `origin/personal`.

### API-REV-003 — Round 3: MUT-01, REL-01, DSK-01 and DSK-02 on the merged state

- Triggering role, report path, and round: Code Reviewer; `code-review-report.md` ("Round 7", CRR-008, Pass; Large, High risk; the DR-001 fix, targeted delta); round 3. Ticket head `376a181b35` (its code is `65664eb1c3`; the review commit adds tickets only); base merge `e1434a8883` (`origin/personal` `d05a365fff`).
- Triggering finding or case IDs: delivery's DR-001 (`delivery-revision-record.md`): the base's autobyteus-623 removed `resolveTestDatabaseLocation`, `databaseUrlOverride` and `removeOwnedTestRuntime`'s second argument, which broke the ticket's E2E harness; fixed by the implementation (IR-007) in `listing-harness.ts`, the browser probe and my two ticket probes. The review asked me to rerun MUT-01, REL-01, DSK-01 and DSK-02 on the merged state, the cases the harness break blocked.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: DR-001, IR-007, CRR-008.
- Coverage decisions or durable test paths changed: none by me. The implementation changed `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts` and `autobyteus-web/tests/e2e/application-listing-probe.mjs` (the base's test-runtime API; no check changed) and my probes `api-release-emulation.mjs`, `api-second-node.mjs`; I changed the REL-01a message text in `api-release-emulation.mjs` to the docs' current words. These are for the proportional test-code review update.
- Cases added, changed, removed, or rechecked: rerun MUT-01, REL-01, DSK-01, DSK-02 (as asked), FSB-01 (the merge changed build inputs on both sides and its app is the one DSK uses), GATE-01 (with the Secret Gate, now run); reused (named in the report's Notes): API-46-10…19, SRV-01, EXT-01, EXT-02 (IMP-50…54 at `65664eb1c3`), BRW (IMP-53, DEL-19), WEB-01/02, RU-05/06, ARCH-01/01b (DEL-03, DEL-05, DEL-10, DEL-17, DEL-18), KEY-01, BASE-01, DOC-01 (closed by delivery's docs edit).
- Commands, environment, fixture, or broader-validation delta: ENV-7 to ENV-9 (see the report); `pnpm -C autobyteus-server-ts build` at the merged state; `pnpm -C applications/brief-studio build` with the merged devkit; the generated `build-linux-arm64` job on a fresh clone of `376a181b35` (1.5.15-beta.8); a second built node by `probes/api-second-node.mjs` on the new bootstrap API; the rebuilt app as UID 20391 on its own display.

#### Prior Failure Resolution

None (the prior result, API-REV-002, was `Pass`; no failure was open). The harness break that delivery found (DR-001) was a merge effect, not a failure of this ticket's behavior; MUT-01 r3 shows the durable tests still fail when the product is wrong.

- Canonical artifacts and sections updated: coverage investigation (Round 3: The Merged State); execution coverage report (Round, environments ENV-7…9, the rerun and reused rows' Notes, Acceptance-Criteria Proof, scorecard, broader validation, desktop, durable coverage, cleanup, result); progress log; evidence `API-*-r3-*`, `API-REL-01-r3-release-emulation/`, `API-DSK-r3-desktop/`.
- Prior result and confidence: `Pass`; 95% (post-repository 94%)
- Current result and confidence: `Pass`; final confidence 95% (post-repository 94%); every category at 95% or above
- New or remaining failure IDs: none
- Recommended owner: not applicable (`Pass`); the Code Reviewer updates the proportional test-code review, then delivery resumes
- Remaining risks, blocked evidence, or untested scope: the real signed listing until OA-002 (delivery runs `probes/api-post-release-check.mjs`); macOS, Windows, x64 and Docker; the native file dialog; the two host-limited steps of the release job; the base keeps moving (delivery refreshes it again and replans what is new).
