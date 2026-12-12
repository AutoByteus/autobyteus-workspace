# API/E2E Coverage Investigation — autobyteus-781 iOS release fix (SR-017)

## Investigation Meta

- Requirements: `requirements-doc.md` (UC-S1..S3, REQ-S1..S4, AC-S1..S4, DEC-S1 = derive by suffix)
- Design: `design-spec.md`; investigation: `investigation-notes.md`; solution history: `solution-revision-record.md` (SR-017)
- Implementation: `implementation-handoff.md`, IR-001 (`1f967fba6d`; `123da58dc4` corrects references only)
- Route: Small / Low, direct (no architecture or code review); my result goes to delivery on `Pass`
- Origin: Release iOS run `48892893115` for `v1.5.16-beta.5` (`7a2d6fab58`), job "Build And Test iOS App", step "Generate, build, and run implementation checks": `ApplicationsRealNodeUITests` (my 781 API/E2E class) skipped 4 tests, `Simulator smoke failed: UI smoke tests were skipped.`, exit 2
- Testing guideline: `TESTING.md` (Fresh-start build: `*/scripts/**` is a build input, so a fresh clone with the job's steps in order; Machine load), `autobyteus-ios/README.md` (Simulator smoke; release contract check)
- My worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-ios-smoke`, branch `codex/autobyteus-781-ios-smoke-fix-api-e2e` at `123da58dc4`

## Supported Scenarios And Real Usage

| UC | Status | Evidence | Coverage |
| --- | --- | --- | --- |
| UC-S1 release tag → smoke runs only fake-node UI tests, none skips | Changed | release-ios.yml:211 calls the script unchanged | the job's step from a fresh clone of the fix commit (API-S1) |
| UC-S2 a new `…RealNodeUITests` class is left out without a script edit | New | DEC-S1 | AC-S2 throwaway class in the same clone (API-S2) |
| UC-S3 a real-node class still runs on its own by `-only-testing` | Passing through | README | unchanged path; the class sources are untouched (diff), not rerun (no real node needed for the fix) |

## Changed Surface And Boundary Classification

| Surface | Affected | Changed boundary | Repository evidence | Risk not exercised | Mode |
| --- | --- | --- | --- | --- | --- |
| Process / lifecycle (release build script) | Yes | `ios-simulator-smoke.sh` builds its `-skip-testing` list from the class declarations | IMP-01..04 (derivation under bash 3.2, syntax, shellcheck, no class name in the script) | xcodebuild honoring the array; the real test run; the release job's order from a fresh clone | the job's commands on my own simulator (Lifecycle) |
| All others | No | — | — | — | — |

## Project Execution Discovery

| Path | Purpose | Learned |
| --- | --- | --- |
| `.github/workflows/release-ios.yml` job `build-ios` | the release path | `pnpm install --frozen-lockfile`; `ios-icon:check`; `prepare-demo-web.sh --build`; then one step: contract check, `generate-project.sh`, simulator `build`, core + hosted tests, `ios-simulator-smoke.sh`; runner Xcode 27.2 (mine 26.1.1) |
| `autobyteus-ios/scripts/select-ios-simulator.py` | simulator choice | `IOS_SIMULATOR_NAME`: I use my own "api781rel iPhone 17" so no existing simulator is touched |
| `TESTING.md` Machine load | one heavy run at a time; above load 20 do lighter work first | the Xcode run is my only heavy run |

## Existing Durable Coverage Inventory

| Path | Intent | Decision |
| --- | --- | --- |
| `autobyteus-ios/scripts/ios-release-contract-check.py` | static release contract; does not read the smoke's skip list | Still Valid (runs first in the step; passes on both trees, so it neither caught nor blocks this) |
| `autobyteus-ios/scripts/ios-simulator-smoke.sh` exit-2/exit-3 checks | the smoke's own assertions | Still Valid (unchanged, AC-S3); they are the check that runs here |

## Planned Cases

| Case ID | Criteria | Surface | Kind | Command / Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-S0 | origin | release job on the tag | Temporary Probe | fresh clone of `7a2d6fab58`, the job's steps, smoke | reproduce the release failure locally (exit 2) before judging the fix |
| R-S1 | AC-S2 (derivation), AC-S3, REQ-S4 | script | Reused | IMP-01..04 | script unchanged since; I also reran the derivation, syntax and contract check on the tree (light) |
| API-S1 | AC-S1, AC-S3, UC-S1 | release job on the fix | Existing Test | fresh clone of `123da58dc4`; install, icon check, demo build, contract check, generate, simulator build, core + hosted tests, `ios-simulator-smoke.sh` | the release path, in order |
| API-S2 | AC-S2, UC-S2 | smoke | Temporary Probe | same clone + throwaway `ZzzRealNodeUITests` (one `XCTSkip` test); smoke; file removed | AC-S2 asks for an uncommitted throwaway |

## Not Tested / Infeasible / Deferred

| Behavior | Reason | Risk | User only | Follow-up |
| --- | --- | --- | --- | --- |
| The release runner itself (Xcode 27.2, signing, TestFlight upload) | needs the runner and its secrets; delivery: no re-dispatch for beta.5 | Xcode version difference; the next tag's run is the proof | No | delivery watches the next tag's Release iOS |

## Other Release Workflows (delivery's item 4, report only)

- Android (`release-android.yml`): `./gradlew --no-daemon clean :app:assembleDebug|assembleRelease`; no test task, nothing that runs or counts skipped tests.
- Desktop (`release-desktop.yml`): `pnpm build:electron:mac|linux|windows` (guards, typecheck, packaging); no test run; the web typecheck does not include the `.mjs` probe files.
- Server Docker, application SDK, the two Windows workflows: no phone or real-node tests.
- The beta.5 runs agree: Android APK Release `48892893497`, Server Docker `48892893128`, Desktop `48892893038` all `success`; only iOS `48892893115` failed.
