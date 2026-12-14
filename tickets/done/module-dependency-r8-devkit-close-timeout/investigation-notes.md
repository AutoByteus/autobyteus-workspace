# Investigation Notes · autobyteus-101 (Task 98 Round 8) · module-dependency-r8-devkit-close-timeout

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout`, branch `codex/module-dependency-r8-devkit-close-timeout`, created right after `git fetch origin personal` from origin/personal `0de9c32a7c04ade59cd30a387ae02a91406ffc99`.
- K = `autobyteus-application-devkit`.

## Initial Request And Clarifications

- User, 2026-12-14: "you decide … just follow the same approach and do it slowly and steady". Next item of autobyteus-98's ranked plan, rank 4, after Round 7's first cut. analysis.md:78 names "devkit process lifetime"; the pair assessment is "L: process lifetime policy" (tickets/done/module-dependency-analysis/evidence/assessments.tsv). I chose it over rank 4's core "endpoint policy" leaf (utils/gemini-helper.ts → llm/llm-endpoint.ts), which would touch 13 importers; this cut needs one new file and two import edits.
- Project Task Manager created **autobyteus-101** (part of 98). Done-when, verbatim: "The close-within-timeout primitive (closeWithinTimeout and ProcessShutdownTimeoutError) lives in a leaf under engine/; engine imports nothing from development; development-process-lifetime.ts imports the primitive from engine; no other file changes behaviour. Behaviour is unchanged (same timeout, error class, message and force-kill path), shown by the existing devkit tests plus a test of the moved primitive where the existing ones do not cover it. The autobyteus-98 module-cycle check shows development <-> engine removed at depths 1, 2 and 3 and no pair added. Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded." Constraints: re-fetch before the merge; send the merge commit; no rule-file change without the user's yes; **no devkit publish, version or tag this round**; no node touched.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | The only engine → development import in K/src: engine/autobyteus-engine-controller.ts:4–7 imports `closeWithinTimeout` and `ProcessShutdownTimeoutError` from development/development-process-lifetime.ts. They are used in `stopNow()` (:257–268): `closeWithinTimeout(() => this.ended, 'The AutoByteus engine', stopTimeoutMs ?? ENGINE_STOP_TIMEOUT_MS)`. On `ProcessShutdownTimeoutError` it logs `${message} It was force-stopped.` and sends SIGKILL; any other error is rethrown. | Read, `git grep` |
| E2 | development/development-process-lifetime.ts (66 lines). Lines 1–27 are the generic primitive: `ProcessShutdownTimeoutError` (message `${label} did not close within ${timeoutMs}ms.`, name set) and `closeWithinTimeout(close, label, timeoutMs = 15_000)` (a race with a timer, cleared in `finally`). These have no imports. Lines 28–66 are the development shutdown: `ignoreOutputErrors` and `waitForDevelopmentShutdown` (SIGINT/SIGTERM/SIGHUP, terminal write errors ignored), which use the primitive. | Read |
| E3 | Users of the two primitive names: only those two files (`git grep` over K). Users of `waitForDevelopmentShutdown`: commands/start.ts:12, development/standalone-development-session.ts:17, studio-development-session.ts:5 and tests/helpers/engine-host-parent.mjs:7 (via `../../dist/development/development-process-lifetime.js`). All unchanged by the split. | `git grep` |
| E4 | Direction: development and commands already import engine (commands/config.ts, start.ts; development/standalone-development-session.ts:2 → engine). engine is the lower side, so the primitive belongs under engine/ and development keeps importing engine. | `git grep` |
| E5 | **Measured by experiment** (throwaway worktree at the base; lines 1–27 moved verbatim to engine/close-within-timeout.ts; two import edits; committed; `check.mjs --ticket`). K depth 1/2/3: 12/29/2 → 12/28/1 each. Totals 94 → 93, 229 → 228, 263 → 262. **New pairs: 0.** Gone: development ↔ engine at depths 1, 2 and 3. "review: no finding". Devkit `tsc --noEmit` in the experiment showed only 5 TS2307 errors for the unbuilt `@autobyteus/application-sdk-contracts`, none in the changed files. Experiment removed. | Measured (evidence/SD-01-split-experiment-cycle-check.log) |
| E6 | Public surface: K's package `exports` is only `.` → dist/index.js, and src/index.ts exports neither development nor engine modules. The bin is dist/cli.js. No published API changes. The test helper reaches dist/development/development-process-lifetime.js for `waitForDevelopmentShutdown`, which stays there. | Read |
| E7 | Existing coverage: tests/autobyteus-engine.test.mjs:239 asserts `did not close within 400ms. It was force-stopped.` (the timeout and force-kill path through the engine controller). tests/autobyteus-cli-engine.test.mjs:306 asserts the 15000 ms default through the CLI. The pty and engine-host helpers drive `waitForDevelopmentShutdown`'s signal paths. **Not pinned directly:** a non-timeout close error passes through unchanged (not wrapped); the timer is cleared so a fast close leaves no pending timer; `ProcessShutdownTimeoutError.name`; the 15 000 ms default of the primitive itself (only via the CLI). | `git grep`, Read |
| E8 | Docs: DESIGN.md:504 names `development-process-lifetime.ts` as following rule 9's terminal-write rule. That is about the development shutdown, which stays in that file, so the statement stays true and no rule-file change is needed. No other doc names the primitive. Devkit tests run against `dist` (package `test` script builds first and lists test files explicitly). | Read |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None material. The split is verbatim; the import paths are relative within K's src.

## Requirement Implications

- Move lines 1–27 verbatim to `engine/close-within-timeout.ts`; repoint the two imports; add direct tests of the primitive's unpinned behaviors.

## Notes For Architecture Design

- Put the new tests in an existing test file already listed in K's `test` script (for example tests/autobyteus-engine.test.mjs, importing `../dist/engine/close-within-timeout.js`). That avoids a script or catalog change; a new file is acceptable only with its script entry.
