# Implementation Handoff — autobyteus-781 iOS release fix (SR-017)

Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-ios-smoke-fix`. Branch: `codex/autobyteus-781-ios-smoke-fix`. Base: `origin/personal@7a2d6fab58`. Target: `personal`. Paths below are relative to the worktree.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small/Low, direct route. No architecture review and no code review. After the lightweight self-review below, this goes to API/E2E per `get_handoff_rules`.
- Requirements doc: `tickets/in-progress/autobyteus-781-ios-smoke-fix/requirements-doc.md` (UC-S1..S3, REQ-S1..S4, AC-S1..S4, DEC-S1; Approved)
- Investigation notes: `tickets/in-progress/autobyteus-781-ios-smoke-fix/investigation-notes.md`
- Solution revision record: `tickets/in-progress/autobyteus-781-ios-smoke-fix/solution-revision-record.md` (SR-017)
- Design spec: `tickets/in-progress/autobyteus-781-ios-smoke-fix/design-spec.md`
- Supplemental task artifacts: `architecture-handoff.md`
- Design review report: `N/A — not applicable` (independent architecture review not selected)
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: the failed Release iOS run for v1.5.16-beta.5, cited in the investigation notes. The simulator smoke ran the gated `ApplicationsRealNodeUITests`: 4 skips, exit 2.

## Current Implementation Summary

`autobyteus-ios/scripts/ios-simulator-smoke.sh` now builds its `-skip-testing` arguments into a bash array:

- the two fixed exclusions, unchanged: `DemoIPadUITests` and `NativeMediaPlayerUITests`;
- one entry per class declared in `AutoByteusMobileUITests/*.swift` whose name ends in `RealNodeUITests`, read from the class declarations with `sed -nE`, then sorted and de-duplicated.

The script prints the real-node classes it leaves out on one line and passes the array as `"${SKIP_ARGS[@]}"` in place of the four literal lines. The array is filled with a `while read` loop, not `mapfile`, so it works on bash 3.2. The header comment and the README's Simulator smoke paragraph now state the convention. Nothing else changed: the exit-2 skip check, the exit-3 passed-test check, versions, the fake node and simulator selection are as before.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-017
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A (the trigger is delivery's failed release run; no DR entry cited)
- Triggering finding IDs: N/A

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: `design-spec.md` "Classification"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one shell script (+16/−6 lines) and one README sentence. No product code, data, API, workflow, Xcode project or test file changed, so the escalation trigger did not fire.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes` (see "Lightweight Self-Review")
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-S1 | A release tag's smoke runs only fake-node UI tests; none skips; TestFlight proceeds | `release-ios.yml:211` (unchanged) → `ios-simulator-smoke.sh`. `SKIP_ARGS` = 2 fixed + {Applications, NativeMedia, NativeVideo}RealNodeUITests derived from the declarations → `xcodebuild … "${SKIP_ARGS[@]}"` | The derivation was checked against the real test folder (IMP-01). The simulator run itself (AC-S1) is API/E2E's. |
| UC-S2 | A new `…RealNodeUITests` class is left out without a script edit | The `sed` over the class declarations | Fixture check (IMP-01): duplicate, spaced, indented and non-`final` declarations are picked up once. A longer name (`…RealNodeUITestsHelper`) and a commented-out declaration are not. A folder with no real-node class leaves the two fixed entries, with `set -u` safe. |
| UC-S3 | `-only-testing:` runs from the README are untouched | No change to the README's real-node run sections | Preserved. |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-ios/scripts/ios-simulator-smoke.sh`: the header sentence, the `SKIP_ARGS` derivation block before `xcodebuild`, and `"${SKIP_ARGS[@]}"` in the call.
- `autobyteus-ios/README.md`: one sentence in the Simulator smoke paragraph, about line 101.

## Important Assumptions

- A real-node class is declared as `class` or `final class` at the start of a line, optionally indented, with nothing else before it, as all three current classes are. A `public`, `private` or `@objc` prefix before `class` would not be matched. None exists today, and the design names that grep shape.
- Only `AutoByteusMobileUITests/*.swift` at the folder's top level is read; that is where every UI test class lives today. Subfolders are not searched.

## Known Risks

- The runner's `bash` (`#!/usr/bin/env bash`) may be a newer bash than this Mac's `/bin/bash` 3.2. The construct (array `+=` in a `while read` loop over process substitution, and `"${arr[@]}"` on a non-empty array) behaves the same in bash 3.2 through 5. Only 3.2 was run here, because no newer bash is installed.
- AC-S1 and AC-S2 need the iPhone 17 simulator and a full UI test run; they were not run here (see "Not run").

## Lightweight Self-Review

- Matches design: the derivation uses class declarations, not file names (`DemoIPadUITests` lives in `DemoUITests.swift`), sorted and unique; there is one echo line; no `mapfile` or `readarray`; the array is never empty. Yes.
- AC-S3: the call still carries both fixed `-skip-testing` entries. `git diff` shows the skip check (`Test skipped`, exit 2) and the passed-test check (exit 3) untouched.
- AC-S2 (script half): the script contains no `…RealNodeUITests` class name, only the suffix (`grep -oE '[A-Za-z0-9_]+RealNodeUITests'` counts 0).
- AC-S4: the header now states the rule (a class ending in `RealNodeUITests` needs a real node, the smoke leaves it out by that suffix, so name new ones that way). The DemoIPad and NativeMediaPlayer sentences stay. The README sentence says the same.
- `set -euo pipefail`: a `sed` failure inside the process substitution is not caught by `pipefail`. The only way it fails is a missing test folder, and `xcodebuild` would fail right after.
- shellcheck 0.11.0: no findings.
- Dead code: none left; the four literal lines were replaced, not kept.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix (release blocker) with a durable guard, per DEC-S1 (B).
- Reviewed root-cause classification: a second hand-kept copy of "which classes need a real node" (the literal list), which a new class missed.
- Reviewed refactor decision: derive the list from the class-name suffix, the one place the fact is stated.
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the script no longer names any real-node class.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No` (the literal real-node lines were removed)
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (N/A for a shell script)
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: None. The design suggested `grep -hoE … \b` and I used `sed -nE` with an explicit non-word boundary instead. It does the same thing in one step, and on both BSD and GNU, without relying on `\b` in `grep -E`.
- Changed source implementation files stayed within size guardrails: `Yes` (the script has 98 lines)
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (no data)
- Implementation follows it: `Yes`

## Environment Or Dependency Notes

- macOS (Darwin 25.5.0), `/bin/bash` 3.2.57, shellcheck 0.11.0. No node, no secret, no tag and no workflow dispatch were used.
- Machine load was 55–62 during this round. The full simulator smoke was not run (heavy, and API/E2E's).

## Checks Run

Evidence: `tickets/in-progress/autobyteus-781-ios-smoke-fix/evidence/implementation/`. All checks ran on the working tree over `41c04ac508` (SR-017 route record, after `a01f87f250`), committed unchanged as the IR-001 commit `1f967fba6d`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | The script's derivation block (from `# The UI tests left out` to its `echo`), cut out into a script with `set -euo pipefail` and `ROOT_DIR="$1"` that prints `SKIP_ARGS`. Run with `/bin/bash` against (a) `autobyteus-ios`, (b) a fixture folder with duplicate, spaced, indented, non-`final`, longer-named and commented-out declarations, (c) a fixture with no real-node class | IR-001 tree | macOS, `/bin/bash` 3.2.57 | the derivation | UC-S1, UC-S2, REQ-S1, REQ-S2, AC-S2 (derivation half) | Pass | `derivation-check.log` | (a) `ApplicationsRealNodeUITests NativeMediaRealNodeUITests NativeVideoRealNodeUITests` + the 2 fixed entries; (b) `BarRealNodeUITests FooRealNodeUITests IndentedRealNodeUITests` only; (c) `none` + the 2 fixed entries, exit 0 each |
| IMP-02 | `/bin/bash -n autobyteus-ios/scripts/ios-simulator-smoke.sh` | IR-001 tree | macOS, bash 3.2 | whole script syntax | — | Pass | — (command output `syntax-ok`) | no output, exit 0 |
| IMP-03 | `shellcheck autobyteus-ios/scripts/ios-simulator-smoke.sh` | IR-001 tree | shellcheck 0.11.0 | whole script | — | Pass | `shellcheck.log` | no findings, exit 0 |
| IMP-04 | `grep -oE '[A-Za-z0-9_]+RealNodeUITests'` on the script, and `git diff` of the script filtered for the skip and passed-test checks | IR-001 tree | macOS | script text | AC-S2 (script half), AC-S3 | Pass | — (recorded in Lightweight Self-Review) | 0 class names; the checks are untouched |

- Base merged this round: `No`
- Not run, and why:
  - AC-S1 (the full `ios-simulator-smoke.sh` run on the iPhone 17 simulator, exit 0, no skips, no `ApplicationsRealNodeUITests` case) and AC-S2's throwaway `ZzzRealNodeUITests` run: these need a full simulator UI test run. API/E2E owns the authoritative simulator evidence, and load was 55–62.
  - The release workflow: no tag and no dispatch, by constraint.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: a test-harness script and a README; no rendered surface changes.

## Downstream Coverage Hints / Suggested Scenarios

- AC-S1: `autobyteus-ios/scripts/ios-simulator-smoke.sh <dir>` on iPhone 17.
  - Expect the line `Simulator smoke leaves out the real-node UI test classes: ApplicationsRealNodeUITests NativeMediaRealNodeUITests NativeVideoRealNodeUITests`, then exit 0.
  - The log has no `Test skipped` and no `ApplicationsRealNodeUITests` test case.
  - 9 tests run, per the design's use-case walk.
- AC-S2: add an uncommitted `ZzzRealNodeUITests` with one `XCTSkip` test to `AutoByteusMobileUITests/`, then run again. Expect it in the echo line, not run, exit 0. Remove it afterwards. Regenerate the project if needed: the script runs `generate-project.sh` itself.
- Possible docs-sync item for delivery: `docs/ios_mobile_access.md:67` names the media real-node classes as "not part of the smoke run" but not `ApplicationsRealNodeUITests`, and doesn't state the suffix rule. It was outside this round's Change Scope, so I left it unchanged.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-S1 and AC-S2 on the iPhone 17 simulator, as above. No real node and no secret are needed.
