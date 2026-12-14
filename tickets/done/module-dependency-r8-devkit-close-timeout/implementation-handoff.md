# Implementation Handoff · autobyteus-101 (Task 98 Round 8) · module-dependency-r8-devkit-close-timeout

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Architecture review ARCH-REV-001 passed 10.0/10 with no findings (design SR-002, `task_size` Small, `architectural_risk` Low, reviewed under the user's standing rule DEC-004). `get_handoff_rules`: Small/Low is the direct API/E2E route; DEC-004 adds an independent code review before merge, so this handoff goes to `/api_e2e_engineer` and `/code_reviewer`.
- Requirements doc: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/requirements-doc.md
- Investigation notes: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/investigation-notes.md
- Solution revision record: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/solution-revision-record.md
- Design spec (required on every route): /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/design-spec.md
- Supplemental task artifacts: None (the designer's measured experiment `evidence/SD-01-split-experiment-cycle-check.log` is its evidence E5)
- Design review report: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/design-review-report.md
- Architecture review revision record: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/architecture-review-revision-record.md
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation)
- Implementation coverage investigation (written before any check): /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/implementation-coverage-investigation.md (§8 execution notes added after)

## Current Implementation Summary

`ProcessShutdownTimeoutError` and `closeWithinTimeout` (lines 1–27 of `autobyteus-application-devkit/src/development/development-process-lifetime.ts`) now live, byte for byte, in the new import-free `autobyteus-application-devkit/src/engine/close-within-timeout.ts`. The engine controller imports them from `./close-within-timeout.js`; `development-process-lifetime.ts` imports them from `../engine/close-within-timeout.js` and no longer defines them (no re-export). The devkit's only engine → development import is gone, and `development ↔ engine` is no longer a reciprocal pair at depths 1–3. Four direct cases of the primitive were added to `tests/autobyteus-engine.test.mjs`; they ran green against the module at its old path first (commit `bf1eb1a396`), then against the moved module.

- Implementation cycle: `Initial`
- Implementation revision record: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/implementation-revision-record.md
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Worktree: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout; branch `codex/module-dependency-r8-devkit-close-timeout`; base `origin/personal` `0de9c32a7c` (re-fetched at the end: the tip is still the base). Commits since the base: `9a4c68875d`, `5d5ac99eee` (designer, reviewer), `ee06fd189f` (coverage investigation), `bf1eb1a396` (tests first), `36959d699f` (the move), `4e21e98a09` (evidence, FU-001), and the commit that adds this handoff (the final HEAD).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): Small
- Architecture risk (`Low`/`High`): Low
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk (Mandatory)"; `design-review-report.md` (Pass); `evidence/SD-01-split-experiment-cycle-check.log`
- Classification confirmed or changed: Confirmed
- Evidence and rationale for confirmation or change: a verbatim 27-line move to a new import-free leaf, one import path edit in the controller, one added import line in the development file, and four added test cases; four paths, 85 insertions and 28 deletions outside the ticket folder. The graph result equals the designer's measured experiment exactly (IMP-07 against SD-01); the devkit suite passes 121 of 121; both typechecks stay at baseline; no public export, manifest, script, data or rule-file change.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): Direct API/E2E (`/api_e2e_engineer`), plus an independent code review (`/code_reviewer`) by the user's standing rule DEC-004
- Lightweight implementation self-review completed for the direct route: Yes (below: the module is import-free and 27 lines, the controller and the development file only changed their import lines, no dead code is left in the touched files, no shim or re-export)
- New design impact or escalation trigger: None

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed: engine imports nothing from development; development imports the primitive from engine; the pair is gone at D1–D3, none added | `engine/autobyteus-engine-controller.ts:4–7` → `./close-within-timeout.js`; `development/development-process-lifetime.ts:1` → `../engine/close-within-timeout.js`; new `engine/close-within-timeout.ts` | Done. IMP-05a/05b (no engine → development import, one definition of each name, verbatim), IMP-07 (12/29/2 → 12/28/1 at every depth; totals 93/228/262; 0 new) |
| UC-002 | Refactored: stopping the engine; on timeout log `<message> It was force-stopped.` and SIGKILL; other errors rethrown | `AutoByteusEngineController.stopNow` (`:257–268`, unchanged) → `closeWithinTimeout` (moved) | Unchanged behavior. `autobyteus-engine.test.mjs` "an engine that never finishes closing is force-killed after the stop timeout" (`ok 73`) and the CLI 15 000 ms case (`ok 59`) pass; the four direct cases pin the primitive |
| UC-003 | Refactored: Ctrl-C, SIGTERM, terminal close → `waitForDevelopmentShutdown` closes within its budget | `development-process-lifetime.ts` `waitForDevelopmentShutdown` (lines 29–66 of the base, unchanged) → `closeWithinTimeout` (imported) | Unchanged behavior. The Ctrl-C, SIGTERM, terminal-close and write-error cases (`ok 56`, `ok 79`–`ok 83`) pass through the new import |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-application-devkit/src/engine/close-within-timeout.ts` (new, 27 lines, sha256 `c39142b0084a40ae914f2506d16f9abd7ceccfa1ab2079d09cbd7be27e515633`, no imports, exports `ProcessShutdownTimeoutError` and `closeWithinTimeout`)
- `autobyteus-application-devkit/src/development/development-process-lifetime.ts` (+1 −27: the import line replaces the definitions; `ignoreOutputErrors` and `waitForDevelopmentShutdown` unchanged)
- `autobyteus-application-devkit/src/engine/autobyteus-engine-controller.ts` (+1 −1: the module specifier)
- `autobyteus-application-devkit/tests/autobyteus-engine.test.mjs` (+56 −0: the import block and the four `closeWithinTimeout:` cases, placed after the force-stop case)

Review focus: the move is byte for byte (IMP-05b `cmp`); the controller diff is the specifier only; the four cases would fail on a real defect (IMP-08, six mutations); the graph result equals SD-01.

## Important Assumptions

- The new module carries no doc comment: AC-001 requires its text to equal the old lines 1–27, and a comment would break that (the design called a comment optional).
- The new test cases import the built module (`../dist/engine/close-within-timeout.js`), as every devkit test does; the `test` script builds first.

## Known Risks

- **Pre-existing, not from this ticket: `.tmp-tests/` debris (FU-001, not urgent).** `pnpm -C autobyteus-application-devkit test` leaves `autobyteus-application-devkit/.tmp-tests/` untracked and unignored; `pnpm check:module-cycles --ticket` then exits 2 ("uncommitted changes in files the check reads"). **A role that runs the cycle check after the devkit tests must `rm -rf autobyteus-application-devkit/.tmp-tests` first** (or run the cycle check first). Never `git add` it. Earlier tickets recorded the same behavior (application-sdk-npm-publishing FU-005, autobyteus-810 FU-004, autobyteus-789 FU-012).
- `t.mock.timers` prints `ExperimentalWarning: The MockTimers API is an experimental feature` once to stderr on Node 22 (visible in `IMP-06a-devkit-test-after.log`); it does not affect any result. The design offered mock timers or an injected timer for the 15 000 ms case; I chose mock timers so the case never waits.
- The timer cases count `process.getActiveResourcesInfo()` `Timeout` entries before and after a call that completes within microtasks (no event-loop turn), so another test's timers cannot change the count between the two reads.
- Not exercised: the real-engine `test:engine-config` gate and `application-sdk:verify-packed` (see "Not run").

## Task Design Health Assessment Implementation Check

- Reviewed change posture: split a generic primitive from its policy user and place it on the lower side (design: Cause L, "a shared primitive on the wrong side")
- Reviewed root-cause classification: L
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): Refactor Needed Now (this move)
- Implementation matched the reviewed assessment (`Yes`/`No`): Yes
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): N/A
- Evidence / notes: the code path matched the design (E1–E3 re-checked by IMP-01: two files use the two names; four files import `waitForDevelopmentShutdown`, which stays).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no re-export from `development-process-lifetime.ts`, no alias)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (the lines left the development file; no unused import or export remains: `tsc` builds clean, and both names are used in both importers)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes` (IMP-11a: 26, 38 and 333 non-empty lines; the largest source change is 28 lines)
- Notes: the base file `development-process-lifetime.ts` shrinks from 66 to 40 lines.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (no stored or exchanged data)
- Design-spec decision reference: `design-spec.md` "Persisted Data / State Transition Decision" (None)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: N/A
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- All checks ran in a private loopback-only network namespace with a scratch HOME and TMPDIR (so no user node, no real data and no port 8001 can be reached), `pnpm` 10.28.2, Node v22.23.5, Linux aarch64. The worktree was installed with `--ignore-scripts`; the devkit's `test` script builds the workspace dependencies and the devkit itself (`dist/` folders are untracked build output and are not committed). The web and server typechecks need the Prisma engines staged in the scratch HOME (I copied them from the local cache; the first attempts without them failed offline, see IMP-09b/c).
- Rule 12 (fresh-clone start) is not triggered: no script, tsconfig, codegen or cross-package import change (the reviewer's instruction).
- No devkit publish, version change or tag (Task 101's constraint): `package.json` is untouched (IMP-05b, IMP-10a).

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `bash evidence/IMP-scripts/imp-inventory.sh` (`git grep` inventory of the two names, the module path, the engine → development edge) | `ee06fd189f` (documents only; the code is the base `0de9c32a7c`) | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-devkit/src/engine`, `src/development`, `src/commands`, `tests/helpers` | AC-001 (before) | Pass | `IMP-01-inventory-before.log` | `autobyteus-application-devkit/src/engine/autobyteus-engine-controller.ts:7:} from '../development/development-process-lifetime.js';` is the only engine → development import; `definition count: 2` (one per name, both in `development-process-lifetime.ts`); `(not present)` for the new module |
| IMP-02 | `pnpm check:module-cycles --ticket` | `ee06fd189f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | the repository import graph (17 scopes) | AC-002 (baseline) | Pass | `IMP-02-cycles-before.log` | `autobyteus-application-devkit/src: files 49; depth 1 12/29/2; depth 2 12/29/2; depth 3 12/29/2`; `total pairs: depth 1 94; depth 2 229; depth 3 263`; `review: no finding` |
| IMP-03 | `pnpm -C autobyteus-application-devkit test` (builds the workspace dependencies and the devkit, then `node --test` on the ten listed files) | `ee06fd189f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | all of `autobyteus-application-devkit` (10 test files) | AC-003 (baseline) | Pass | `IMP-03-devkit-test-before.log` | `# tests 117`, `# pass 117`, `# fail 0`, `# skipped 0` |
| IMP-04 | `pnpm -C autobyteus-application-devkit exec node --import ./tests/helpers/raised-minimum.mjs --test --test-name-pattern closeWithinTimeout tests/autobyteus-engine.test.mjs` (the four new cases against the module at its old path) | `bf1eb1a396` (tests only) | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `dist/development/development-process-lifetime.js` (the primitive where it is today), `autobyteus-application-devkit/tests/autobyteus-engine.test.mjs` | AC-003 a–d, base parity | Pass | `IMP-04-new-cases-at-base-module.log` | `ok 4 - closeWithinTimeout: without a budget the close gets 15000 ms`; `# tests 4`; `# pass 4`; `# fail 0` |
| IMP-05a | `bash evidence/IMP-scripts/imp-inventory.sh` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-devkit/src` (engine, development) | AC-001 | Pass | `IMP-05a-inventory-after.log` | `## engine -> development imports …` then `(none)`; definitions at `src/engine/close-within-timeout.ts:1` and `:8`; new module `lines: 27`, `import statements: 0`; `development-process-lifetime.ts` `lines: 40` |
| IMP-05b | `bash evidence/IMP-scripts/imp-verbatim.sh 0de9c32a7c` (the new module against the base's lines 1–27 with `cmp`; the rest of the development file against the base's lines 29–66; the controller diff; each name defined once; `package.json` untouched) | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-devkit/src/engine/close-within-timeout.ts`, `src/development/development-process-lifetime.ts`, `src/engine/autobyteus-engine-controller.ts` | AC-001, AC-004 | Pass | `IMP-05b-verbatim-after.log` | `PASS  new module == base … lines 1-27, byte for byte (27 lines, sha256 c39142b0084a40ae...)`; `PASS  controller: exactly 1 line added and 1 removed (1 1)`; `PASS  no devkit version change`; `verbatim check: PASS` |
| IMP-06a | `pnpm -C autobyteus-application-devkit test` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | all of `autobyteus-application-devkit` (10 test files, including the force-stop, Ctrl-C, SIGTERM and terminal-close cases that run through the moved import) | AC-003, REQ-003 | Pass | `IMP-06a-devkit-test-after.log` | `# tests 121`, `# pass 121`, `# fail 0`, `# skipped 0` (117 at the base + the four new cases); `ok 73 - an engine that never finishes closing is force-killed after the stop timeout`; `ok 59 - Ctrl-C on dev and on start force-stops an engine whose close never yields, and leaves no process` |
| IMP-06b | same command as IMP-04, after the move | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `dist/engine/close-within-timeout.js` (the moved module), `autobyteus-application-devkit/tests/autobyteus-engine.test.mjs` | AC-003 a–d | Pass | `IMP-06b-new-cases-after.log` | `ok 1 - closeWithinTimeout: a close that finishes in time resolves and leaves no timer pending` to `ok 4 - … 15000 ms`; `# pass 4`; `# fail 0` |
| IMP-07 | `pnpm check:module-cycles --ticket` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | the repository import graph | AC-002, REQ-002 | Pass | `IMP-07-cycles-after.log`, compared with `SD-01-split-experiment-cycle-check.log` (the counts and removed-pair lines are identical) | `autobyteus-application-devkit/src: files 49 -> 50; depth 1 12/29/2 -> 12/28/1; depth 2 12/29/2 -> 12/28/1; depth 3 12/29/2 -> 12/28/1`; `total pairs: depth 1 94 -> 93; depth 2 229 -> 228; depth 3 263 -> 262`; `new reciprocal folder pairs: 0`; `gone autobyteus-application-devkit/src depth 1: development <-> engine` (and depths 2, 3); `review: no finding` |
| IMP-07a | the first run of IMP-07, after `pnpm -C autobyteus-application-devkit test` had left its scratch folder | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-devkit/.tmp-tests/` (untracked test debris) | AC-002 (setup) | Fail (setup, not the product): the check refused to run; I removed the folder and reran as IMP-07 (Pass) | `IMP-07a-cycles-refused-by-tmp-tests.log` | `module-cycles: cannot compare (exit 2): uncommitted changes in files the check reads (it reads committed trees only): autobyteus-application-devkit/.tmp-tests/…`; recorded as `follow-ups.md` FU-001 |
| IMP-08 | `bash evidence/IMP-scripts/imp-mutations.sh`: six mutations of the moved text (timer never cleared, other error wrapped, default 10 000 ms, `name` not set, message wording changed, plain `Error`), each built and run against the four new cases, then reverted and rebuilt | `36959d699f` (applied then reverted) | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-devkit/src/engine/close-within-timeout.ts`, the four new cases | AC-003, REQ-003 (the cases can fail) | Pass (all six killed) | `IMP-08-mutations.log` | `RESULT: killed` six times, each with its named failing case, e.g. M1 `not ok 1 - closeWithinTimeout: a close that finishes in time resolves and leaves no timer pending` and `not ok 3 - …`; M3 `not ok 4 - closeWithinTimeout: without a budget the close gets 15000 ms`; every block ends `reverted: tracked tree clean (git diff --quiet)`; last line `mutations: all killed, tree clean` |
| IMP-09a | `pnpm -C autobyteus-application-devkit build` (`tsc -p tsconfig.build.json`) | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-devkit/src` | AC-004 | Pass | `IMP-09a-devkit-build.log` | `# exit 0` and no `tsc` error line |
| IMP-09b | `pnpm -C autobyteus-web typecheck` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | the web package and the shared contracts it prepares (no web file changes) | AC-004; TESTING.md "Both typechecks, whatever the change touches" | Pass (the first attempt failed in setup: Prisma engines not staged; kept as `IMP-09b-web-typecheck-attempt1-no-prisma-engines.log`) | `IMP-09b-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` |
| IMP-09c | `pnpm -C autobyteus-server-ts typecheck` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | the server package (no server file changes) | AC-004 | Pass (first attempt failed in setup, as IMP-09b; kept as `IMP-09c-server-typecheck-attempt1-no-prisma-engines.log`) | `IMP-09c-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS` |
| IMP-10a | `pnpm application-sdk:verify` (static check of the four packages' manifests and versions) | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-*/package.json` | AC-004 (no version change) | Pass | `IMP-10a-sdk-verify.log` | `Application SDK versions are consistent.` |
| IMP-10b | `pnpm check:test-catalog` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `TEST-CATALOG.md` against the test files | repository gate | Pass | `IMP-10b-test-catalog.log` | `check:test-catalog: 3595 test files in 65 groups, 718 folder lines; OK` |
| IMP-10c | `python3 scripts/check_licensing.py` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | tracked `package.json` files | repository gate | Pass | `IMP-10c-licensing.log` | `Licensing is consistent.`; `Tracked files scanned: 9890` |
| IMP-10d | `python3 scripts/check_repository_artifact_hygiene.py` | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | tracked paths | repository gate | Pass | `IMP-10d-hygiene.log` | `Repository artifact hygiene check passed.` |
| IMP-11a | `bash evidence/IMP-scripts/imp-scope-oracle.sh 0de9c32a7c` (the product diff against the base) | `36959d699f` | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | `autobyteus-application-devkit` | scope, Scope Guardrail | Pass | `IMP-11a-scope-oracle.log` | `PASS  exactly the four planned paths, kinds A, M, M, M`; `PASS  test file: no line removed (0)`; `PASS  test file: exactly four closeWithinTimeout cases added (4)`; `PASS  no manifest, script, tsconfig, doc, rule file or other package changed (0 other paths)`; `scope oracle: PASS` |
| IMP-11b | `bash scripts/check_secrets.sh 0de9c32a7c..HEAD` | `4e21e98a09` (the six commits before this row; the later commits add only this handoff, the revision record, the coverage notes (§8) and the gate's own log) | Linux aarch64, Node v22.23.5, pnpm 10.28.2, in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with a scratch HOME and TMPDIR; no user node, no real data, no port 8001 | the branch's commits | safety | Pass | `IMP-11b-secret-gate.log` | `secret gate: scanning 6 commit(s) in 0de9c32a7c..HEAD`; `secret gate: PASS (no secrets found)` |

Evidence files are in `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/evidence/`; the scripts that produced them are in `evidence/IMP-scripts/` (`imp-inventory.sh`, `imp-verbatim.sh`, `imp-mutations.sh`, `imp-scope-oracle.sh`).

- Base merged this round: `No` (origin/personal is still `0de9c32a7c`, the base)
- Not run, and why (left to API/E2E, gated, needs a live system):
  - `pnpm -C autobyteus-application-devkit test:engine-config` (config against the real engine; needs the built server and starts a real engine; the changed code is the stop budget, which the force-stop and shutdown cases already drive through a fake engine).
  - `pnpm application-sdk:verify-packed` (installs packed packages and pnpm 11 and the latest from the npm registry; the sandbox is loopback-only). The change adds one file under `dist/engine/` inside the package's `files: ["dist"]` and changes no manifest.
  - Engine commands against an extracted released AutoByteus (TESTING.md Rule 13): not set up here (no extracted release is part of the devkit's `test` script); left to API/E2E. The fake-engine cases cover the stop path.
  - Fresh-clone start, `release:test`, server, core and web test suites, server E2E: nothing in them changed (rule 12 not triggered).
  - Any devkit publish, version change or tag (out of scope by Task 101).

## Test Impact Plan

- Groups picked from `TEST-CATALOG.md`: `app-sdks` (the devkit's `package:autobyteus-application-devkit` layer, 10 files, run as the package `test`; `test:engine-config` 4 files not run) and `others` (`check:test-catalog`, the module-cycle tool).
- Groups not picked, each with its reason: every server, web and core group (none imports `@autobyteus/application-devkit`; the devkit only starts the server's engine as an outside process in its own tests); `app-runtime`, `app-config`, `app-pages`, `app-catalog` (server and web application features); the sample applications under `applications/` (their typecheck, test and pack do not read this module).
- Decisions: Keep every existing devkit test unchanged (`autobyteus-engine.test.mjs` force-stop, Ctrl-C, terminal close, SIGTERM and write-error cases; `autobyteus-cli-engine.test.mjs` 15 000 ms case; the rest of the script). Add four direct cases of the primitive to `tests/autobyteus-engine.test.mjs` (script-listed, so no catalog or script change). No test removed or replaced; no test file added, so `check:test-catalog` is unaffected (IMP-10b).
- Search: `git grep` for the two names and the module path (IMP-01/05a): only the two importers, `DESIGN.md:504` (about the development shutdown; still true) and the four `waitForDevelopmentShutdown` importers.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: the change moves code inside the devkit's CLI and engine layer; it has no rendered frontend. The CLI's printed lines are unchanged (the force-stop message is asserted by the existing cases, IMP-06a).

## Downstream Coverage Hints / Suggested Scenarios

- Rerun the devkit `test` script once at the final commit; remove `autobyteus-application-devkit/.tmp-tests` before any `pnpm check:module-cycles` (FU-001).
- `pnpm check:module-cycles --ticket` (strict at delivery) should still show devkit 12/28/1 at every depth and totals 93/228/262 on the integrated commit.
- Exercise the two real shutdown paths if an extracted AutoByteus is available in an isolated way: `autobyteus-app dev` and `start` stopped with Ctrl-C and SIGTERM (budget message `The AutoByteus engine did not close within 15000ms. It was force-stopped.` only for a hung engine).
- Check `pnpm -C autobyteus-application-devkit pack --dry-run` lists `dist/engine/close-within-timeout.js`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes (Small/Low direct route): an independent coverage investigation and the executable validation of the devkit's shutdown paths. Also an independent code review by `/code_reviewer` (DEC-004).
