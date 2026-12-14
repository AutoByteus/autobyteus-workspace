# Investigation Notes · autobyteus-103 (Task 98 Round 9) · module-dependency-r9-devkit-standalone-target

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target`, branch `codex/module-dependency-r9-devkit-standalone-target`, created right after `git fetch origin personal` from origin/personal `2bd95c6998750fdf118f10490f58db23273f50f1` (Round 8's merge 1ab132b7bd plus its records commit).
- K = `autobyteus-application-devkit`.

## Initial Request And Clarifications

- User, 2026-12-14: "Next round please", within the standing direction "you decide … follow the same approach and do it slowly and steady". Round 8's Architecture Reviewer noted the devkit's remaining pair, development ↔ standalone (ARCH-REV-001 observation, tickets/done/module-dependency-r8-devkit-close-timeout/design-review-report.md). It continues rank 4 of analysis.md (T/L leaves).
- Project Task Manager created **autobyteus-103** (part of 98), done-when as saved: "(1) standalone/ imports nothing from development/, including type imports. The callers (commands/start.ts, commands/config.ts, development/standalone-development-session.ts) keep passing the project state they already resolve, and no other file changes behaviour. (2) Behaviour is unchanged: the same packageRoot, appDataDir and localApplicationId for start and dev, the same overrides, and the same "--dev cannot be combined with --package-root or --data-dir." error. This is shown by the existing devkit tests plus a direct test of the resolver where they don't cover it. (3) The autobyteus-98 module-cycle check shows development <-> standalone removed at depths 1, 2 and 3 and no pair added. (4) Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded." Constraints: re-fetch before the merge and report the merge commit; no rule-file change without the user's yes on the exact wording; no devkit publish, version or tag; no node touched. Known workaround for `.tmp-tests/` (autobyteus-49): run the cycle check before the devkit tests or remove the folder first.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | The only standalone → development import in K/src: `standalone/standalone-application-target.ts:2`, `import type { ApplicationDevelopmentProjectState } from '../development/application-development-project-state.js'` (type-only, cause T). It types the `state` input of `resolveStandaloneApplicationTarget`. | Read, `git grep` |
| E2 | The resolver reads only `input.state.manifest.id` (both modes, `localApplicationId`) and `input.state.outputPackageRoot` (start default packageRoot). Nothing else of the state (`config`, the rest of `manifest`). | Read (file is 42 lines) |
| E3 | The reverse edge: `development/standalone-development-session.ts:10` imports `resolveStandaloneApplicationTarget` (call at :61, mode `dev`). Other callers: `commands/start.ts:34` (mode `start`, state from `resolveApplicationDevelopmentProjectState`, flags `package-root`, `data-dir`), `commands/config.ts:100` (mode `dev` or `start` per `--dev`). Each passes the full `ApplicationDevelopmentProjectState` it resolved, so it stays assignable to any narrower structural type. | Read, `git grep` |
| E4 | `ApplicationDevelopmentProjectState` (development/application-development-project-state.ts) = `Readonly<{ config; manifest: ApplicationSourceManifest; outputPackageRoot: string }>`. It is used by commands and development. Moving it out of development would touch 5 importers plus a test's dist path (tests/application-devkit.test.mjs:480) for no further pair gain. | Read, `git grep` |
| E5 | **Measured by experiment** (throwaway worktree at the base): remove line 2; type `state` as `Readonly<{ manifest: Readonly<{ id: string }>; outputPackageRoot: string }>`; commit; `check.mjs --ticket`. K: 12/28/1 → 12/27/0 at each depth (no reciprocal pair left in the devkit). Totals 93/228/262 → 92/227/261. Gone: development ↔ standalone at depths 1, 2, 3. **New pairs 0**; "review: no finding". Experiment removed. | Measured (evidence/SD-01-standalone-experiment-cycle-check.log) |
| E6 | Existing coverage (all through the CLI, in `tests/application-config-command.test.mjs`, which runs under K's `test:engine-config` script, not `test`; its prepare builds the server): the refusal `--dev cannot be combined with --package-root or --data-dir.` (:188), start's default data dir `.autobyteus/standalone-data` (:144), `--package-root` override (:148, :268), dev's package `.autobyteus/dev/package` (:258), `--data-dir` override (:290). Start/dev through the engine in other files always pass `--package-root`/`--data-dir`. **Not pinned directly, and none in the `test` script:** start's default packageRoot = `state.outputPackageRoot`; dev's data dir `.autobyteus/dev/data`; refusal with `dataDir` alone in dev; `localApplicationId` = `manifest.id` in both modes; relative overrides resolved; the result frozen. | `git grep`, Read |
| E7 | Public surface: K exports only `.` (dist/index.js); src/index.ts exports neither module (Round 8 E6). The resolver and its input type are internal. | Read |
| E8 | Docs: no doc names `standalone-application-target` or `ApplicationDevelopmentProjectState`. GLOSSARY.md:545 and K/README.md:72 describe the start data dir, which does not change. The module's doc comment ("the caller passes the project state it resolved once") stays true. | `git grep` |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None material: a type-only change; the emitted JavaScript of the module changes only by the removed (already erased) type import.

## Requirement Implications

- Narrow the resolver's `state` input to what it reads, owned by standalone; add direct resolver tests in the `test` script.

## Notes For Architecture Design

- Tests in `tests/application-devkit.test.mjs` (script-listed; already imports dist modules of development at :480), importing `../dist/standalone/standalone-application-target.js` and passing a plain object state, which also shows the narrowed input.
