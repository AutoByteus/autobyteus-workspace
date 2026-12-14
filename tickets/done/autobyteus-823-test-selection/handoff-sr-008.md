# Handoff — autobyteus-823, SR-008 and SR-009 (after code review CRR-001 and ARCH-REV-004)

## SR-009 (current, after ARCH-REV-004)

- **AR-012:** DEC-015 applied to the 28 Android `*Test.kt` files: definition `autobyteus-android/app/src/{test,androidTest}/**/*Test.kt`; new group `android-app` with lines `autobyteus-android/app/src/test/` and `autobyteus-android/app/src/androidTest/`; `layerOf` rows 15 `android-unit` (`./gradlew :app:testDebugUnitTest --tests <class>`) and 16 `android-device` (`./gradlew :app:connectedDebugAndroidTest`, emulator or device), before `ios` (17) and `package:` (18); `isTestFile`/`layerOf` cases for both source sets and the helpers `TinyHttpServer.kt` and `RangeFileServer.kt`; AC-001 now 65 groups; proposal section 2 lists both keys.
- **Recommended method adopted:** R18 searches every tracked file by framework marker (JUnit `@Test`, `XCTestCase`, `node:test`, `unittest`, Go `func Test`, Vitest, pytest, bats, Pester). Android was the only missing kind; the other hits are Vitest helpers and two type declarations. Totals: 3,573 test files, 715 lines (707 + 8), 0 problems from `resolve`.
- **AR-013:** DEC-015 now names `node-test`, row 1.
- Approved at SR-009 by the Solution Designer within the founder's direction; the founder is told.

The SR-008 text below stays as written; where it says 45 files, 6 lines, 64 groups or 16 keys, SR-009 makes it 73, 8, 65 and 18.

## SR-008

- **Package:** `autobyteus-823-test-selection`. Task autobyteus-823, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the founder.
- **Classification:** `Architecture Design Complete`, revised. task_size `Large`, architectural_risk `High` (the ticket as a whole; the SR-008 delta itself is small).
- **Workspace:** worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection`, branch `codex/autobyteus-823-test-selection`. Base `origin/personal` at `2da2ce0824`. HEAD `3598dd15a9` (code review docs); implementation range `0c5c22e231..c699a1095a`. Finalization target `origin/personal`.
- **Approval:** requirements Approved at SR-008 by the Solution Designer within the founder's direction (DEC-006, DEC-007; no `Needs user` decision); the founder is told in the conversation.

## Why this round

Code review CRR-001 (Fail, 9.5/10) raised CR-001, a High Requirement Gap: 45 test files of three kinds fall outside REQ-002's test-file definition. `check:test-catalog` could not see them, and "every test belongs to one group" was false. The reviewer offered (a) widen the definition, or (b) state the exclusions. Both change approved text.

## Decision (DEC-015)

Widen, because the founder asked for every test in a feature group.

| Kind | Files | Group | Folder lines | Layer key and command |
| --- | --- | --- | --- | --- |
| `*Tests.swift` under `autobyteus-ios/` | 28 | new `ios-app` (after `phone`) | `autobyteus-ios/AutoByteusMobileAppHostedTests/`, `autobyteus-ios/AutoByteusMobileCoreTests/`, `autobyteus-ios/AutoByteusMobileUITests/` | `ios`: `xcodebuild -project autobyteus-ios/AutoByteusMobile.xcodeproj -scheme AutoByteusMobile -destination '<simulator>' -only-testing:<target> test` (macOS + Xcode, after the README's build steps) |
| `*.type-test.ts` | 4 | `app-sdks` (lines already cover them) | none new | `package:<dir>`: `pnpm -C <dir> test` compiles them |
| `*.node-test.mjs` | 13 | `build-release` (its Code already names `autobyteus-web/scripts`) | `autobyteus-web/scripts/electron-e2e/__tests__/`, `…/electron-launch/__tests__/`, `…/isolated-app/__tests__/` | `node-test` (row 1 of `layerOf`): `node --test <file>` |

Evidence R17: none of the 6 uncovered folders has a line above or below it, so the 6 new lines nest nothing and no file moves. The 13 `node-test` files' 78 tests pass with `node --test` in 0.55 s.

## What changed (read these)

- `requirements-doc.md`: REQ-002 definition, AC-001 (64 groups), AC-004 (new kinds), DEC-015, Approval, Traceability.
- `design-spec.md`: basis, Terminology, Change Scope, the `layerOf` table (renumbered, 16 rows), the new section "SR-008 delta", file mapping, Design Walk.
- `testing-md-proposal.md` section 2: the `node-test` and `ios` keys and their commands.
- `investigation-notes.md`: R17.
- `solution-revision-record.md`: SR-008.
- `follow-ups.md`: the three Sent cells (FU-001, FU-002, FU-008) no longer add an empty column.

Unchanged from SR-007, which ARCH-REV-003 passed: the moves, no-nesting, the services owner, the plan record, the probe proof and TESTING.md's procedure.

## For the implementation round after review

- The SR-008 delta in `design-spec.md` ("SR-008 delta").
- CR-002 and CR-003, the code reviewer's Local Fixes held for the same round (`code-review-report.md`):
  - CR-002: remove `runViewChildren` from `autobyteus-server-ts/tests/unit/api/graphql/app-pages/studio-application-api-services.test.ts:34`.
  - CR-003: the comment at `autobyteus-web/nuxt.config.ts:279` names a spec that does not exist; the file is `components/progress/__tests__/compaction/CompactionActivityItem.spec.ts`.

## Open risks and follow-ups

- FU-009 stays a follow-up: no package script or workflow runs the 13 `node-test` files. They all pass by hand (R17).
- No iOS run in this ticket. The catalog only places the files; running them needs macOS, Xcode and a simulator.
- From CRR-001: live suites proven only by resolution and skip counts (FU-008, Task autobyteus-829); the three probes already red on the base (FU-006); `release:test --ref` stays delivery's.
- Urgent follow-ups already sent: FU-001 = autobyteus-827, FU-002 = autobyteus-828, FU-008 = autobyteus-829. FU-003, FU-005, FU-006, FU-007 and FU-009 go out with the ticket's result. FU-004 was withdrawn into CR-002.

## Expected next step

Independent architecture review of SR-008 (the cumulative package). On a Pass, the reviewer sends it to `/implementation_engineer` for the SR-008 delta together with CR-002 and CR-003, then code review again.

## Route

`get_handoff_rules`: Large/High → `/architecture_reviewer` (SR-008 sent 2026-12-13, ARCH-REV-004 Fail; SR-009 sent 2026-12-13 for ARCH-REV-005).
