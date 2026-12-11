# Investigation Notes — autobyteus-781 iOS release fix (simulator smoke skips the new real-node class)

- Package: autobyteus-781 (Project Task, project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), fix round after the beta `v1.5.16-beta.5` release. No new Task: the PM's route through `/delivery_engineer` (run `delivery_engineer_3e4c7240084847fc911da57e70349f15`).
- Original ticket (finalized, archived): `tickets/done/autobyteus-781-applications-on-phone/` on `origin/personal`.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-ios-smoke-fix`, branch `codex/autobyteus-781-ios-smoke-fix`, base `origin/personal` `7a2d6fab58` (the beta.5 release commit, the tag's commit), finalization target `personal`.
- Authorities read: solution-designer skill (SKILL.md, requirements-engineering.md, design-principles.md, ticket-scope.md, finding-the-cause.md, project-documents.md, handoff.md, all read in this conversation); `DESIGN.md`; `TESTING.md` (iOS row → `autobyteus-ios/README.md`); `autobyteus-ios/README.md` (Simulator smoke).

## Evidence

| ID | Source | Observation | How established |
| --- | --- | --- | --- |
| EV-01 | `/tmp/del781/ios-failed-excerpt.log` (delivery's excerpt of the Release iOS run for `v1.5.16-beta.5`) | "Executed 13 tests, with 4 tests skipped and 0 failures", then "Simulator smoke failed: UI smoke tests were skipped.", exit 2 | Read the log (delivery's evidence) |
| EV-02 | `autobyteus-ios/scripts/ios-simulator-smoke.sh` at `7a2d6fab58`, lines 11-15 and 40-60 | The smoke runs `-only-testing:AutoByteusMobileUITests` and excludes classes with a hand-written `-skip-testing` list: `DemoIPadUITests`, `NativeMediaPlayerUITests`, `NativeVideoRealNodeUITests`, `NativeMediaRealNodeUITests`. Any skipped test fails the run (`grep -Eq 'Test skipped\|with [1-9][0-9]* tests skipped'` → exit 2) | Read the source |
| EV-03 | `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift` (added by 781) | 4 tests; each throws `XCTSkip("Start native-apps-node.mjs and set TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_INFO and _SECRETS.")` without the real-node environment. Not in the skip list → 4 skips → exit 2. Matches EV-01's count of 4 | Read the source; count matches the log |
| EV-04 | `grep -hoE '^[[:space:]]*(final )?class [A-Za-z0-9_]+RealNodeUITests\b' AutoByteusMobileUITests/*.swift` | `ApplicationsRealNodeUITests`, `NativeMediaRealNodeUITests`, `NativeVideoRealNodeUITests`: every class that needs a real node already carries the `RealNodeUITests` suffix; no other UI test class does. `DemoIPadUITests` is declared inside `DemoUITests.swift` (a class name is not always its file name) | Ran the grep on `7a2d6fab58` |
| EV-05 | `.github/workflows/release-ios.yml:196-211` | Release iOS runs core + app-hosted tests (`-only-testing:AutoByteusMobileCoreTests`, `AutoByteusMobileAppHostedTests`), then the smoke script. The UI test classes run only in the smoke | Read the source |
| EV-06 | `.github/workflows/release-android.yml:271-309` | Android release runs `./gradlew --no-daemon clean :app:assembleRelease` (or `assembleDebug`) only: no unit, instrumented or UI tests. 781 changed no file under `autobyteus-android` (diff `a5fd918..ae1be23c77`) | Read the source; git diff |
| EV-07 | `.github/workflows/release-desktop.yml` (all `run:` steps), `release-server-docker.yml` | Desktop: hygiene, licensing, install, build-trust, `pnpm build:electron:*`, packaging and file-existence checks (`test -n`/`test -f`); no test suite (no vitest, playwright or `pnpm test`). Server Docker: no test run. 781's real-node checks (`phone-probe` scripts, gated vitest) are not run by any release workflow | `grep` of the workflows for `vitest\|playwright\|pnpm.*test\|gradlew\|xcodebuild` |
| EV-08 | 781 records (`api-e2e-execution-coverage-report.md`, API-10) | 781's iOS evidence ran `ApplicationsRealNodeUITests` alone with `-only-testing` against `native-apps-node.mjs`; the smoke script was not run after the class was added | Read the archived reports |

## Cause

The smoke script's exclusion list is a second, hand-kept copy of a fact the test files already state (which classes need a real node). 781 added a fourth such class and did not update the copy, and the iOS smoke, which runs only in the release workflow and in manual runs, was not run after the class was added (EV-08). The failure stays hidden until a release tag. Classified as ours (test wiring), not a product defect: the shipped app and server are unaffected.

## Blind spot in other release workflows (report only)

- **Android:** none. The release only assembles; no test class can skip or fail it, and 781 added no Android test (EV-06).
- **Desktop and server:** none of this kind. The workflows run no test suite, so a gated real-node test can neither skip-fail nor be missed there (EV-07). (That they run no tests at all is a separate, older property of the workflows; not widened here.)

## Reproduction

Asked by delivery of `/api_e2e_engineer` (fresh start, simulator smoke at `7a2d6fab58`); its report comes to the Solution Designer and is recorded in `solution-revision-record.md` when received. The cause above is established from source and the release log (EV-01..EV-04), with matching counts.

## Unknowns

None that change the design.
