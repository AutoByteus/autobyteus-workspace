# Design Spec: the web typecheck has room again

## Solution And Approval Basis

- Solution revision `SR-001`; requirements baseline SR-001, approved by the Solution Designer within the direction (user informed). User approval of the design: not required
- Design status: `Ready`; investigation: `investigation-notes.md` (F1 to F11), measurements in `evidence/SD-01-heap-and-inputs.txt`
- Authorities read 2026-12-29: `references/design-principles.md`; repository `DESIGN.md` (rules 1, 5, 12 apply). No conflicts

## Current State

`pnpm typecheck` in `autobyteus-web` builds the shared types, runs `nuxt prepare` (which writes `.nuxt/tsconfig.json`), then `scripts/typecheck.mjs` passes four programs to the shared runner `scripts/typecheck-gate/run-typecheck-gate.mjs`. Nuxt fills the generated `exclude` from the workspace folder it finds itself, and it takes the outermost folder with a `pnpm-workspace.yaml` (F1, F2). Below `/Users/normy/autobyteus_org` that is the wrong one, so 146 more files are read (F3) and the compiler passes its 4096 MB. A standalone checkout needs 3840 to 4096 MB itself (F7).

## Task Size And Architectural Risk

- `task_size`: **Small**. Three source files with a few lines each, one spec
- `architectural_risk`: **Low**. No contract, stored data, security, concurrency or ownership change. The Nuxt value equals what Nuxt already finds in a standalone checkout and on the runners (F5). The new limit does not raise the compiler's real memory (F7)
- Escalate if: the build-only release run fails for memory on a runner, or the setting changes a build in a standalone checkout

## Intended Change

1. **`autobyteus-web/nuxt.config.ts`:** in `baseConfig`, add `workspaceDir: '..'`. Nuxt resolves it against the web package, so it is the repository root in every checkout. Comment: Nuxt would otherwise take the outermost folder with a `pnpm-workspace.yaml`, and a checkout inside another workspace would type-check this repository's own `node_modules`.
2. **`autobyteus-web/scripts/typecheck.mjs`:** `NUXT_APP_HEAP_MB = 6144`. Replace the outdated numbers in its comment: measured 2026-12-29 (macOS arm64, Node 22), it aborts at 3840 MB and passes at 4096 MB; maximum RSS about 4.5 GB, which fits the 7 GB runners. `CROSS_PACKAGE_TESTS_HEAP_MB` stays 4096 (passes at 3072).
3. **`scripts/typecheck-gate/run-typecheck-gate.mjs`:** when `failures` is not empty, the counts can be incomplete. Then
   - print no `fewer errors than the baseline` lines;
   - end the totals line with a plain note that the result is incomplete because of the failure above;
   - keep everything else: the `FAIL:` line with its cause, production errors, new and higher test-file errors (these were really seen), exit code 1, no baseline update.

   Update the file's head comment with this rule. One condition for all failures is enough: the gate is red either way, and the next complete run reports lower counts.
4. **`autobyteus-web/scripts/__tests__/build-release/typecheckGate.spec.ts`:** a compiler that prints one new test-file error and then ends by a signal, with a non-empty baseline: exit 1, the cause, the incomplete note, the new error, no `fewer errors` line; and with `updateBaseline` the baseline file is unchanged. The existing "fewer errors" case stays as it is (AC-007) and should also assert its line, so the two cases differ visibly.

No unit test for item 1: a test that repeats the value proves nothing; AC-001 runs the real thing.

## Change Scope

- In scope: UC-001 to UC-003, the four files above
- Derived consumers: the server package uses the same runner and gets item 3 (F10); no change there
- Left alone: `typecheck-baseline.json`, `tsconfig.json`, `tsconfig.cross-package-tests.json`, the generated `exclude` list in `nuxt.config.ts`, the server gate's limits, **`DESIGN.md`, `TESTING.md`, `RELEASE.md`**
- Follow-ups: None

## Use Cases And Spines

| UC | Target path | Spine |
| --- | --- | --- |
| UC-001, UC-002 | `pnpm typecheck` -> `nuxt prepare` (reads `nuxt.config.ts`, writes `.nuxt/tsconfig.json`) -> `typecheck.mjs` -> `runTypecheckGate` -> `vue-tsc` / `tsc` per program -> verdict | DS-001 |
| UC-003, UC-004 | compiler result -> failures and diagnostics -> comparison with the baseline -> report and exit code | DS-002, attached to DS-001 at `runTypecheckGate` |
| UC-005 | Nuxt dev, test or build -> `nuxt.config.ts` -> workspace folder -> allowed folders, module folders | DS-003 |

## Ownership

| Owner | Decides | Change |
| --- | --- | --- |
| `nuxt.config.ts` | What Nuxt's app project is and where its workspace lies | Now: workspace left to Nuxt's search. After: stated |
| `scripts/typecheck.mjs` | The web programs, their limits, the test-file rule | One limit |
| `run-typecheck-gate.mjs` | Sequence, report, exit policy | What an incomplete run may report |

Overlap check (one pass): the workspace folder had two answers, the repository's own layout and Nuxt's search; the config now decides. "Is the result complete" is decided once, in the runner, from `failures`. Nothing else is held twice. No new dependency, interface, file or pattern.

## Design Health

- Posture: bug fix. Root cause: `Local Implementation Defect` (a value left to a search that depends on the surroundings; a limit the program outgrew; a report that ignores completeness). Refactor needed: no; the owners are right
- Triggers: `Behavior by absence` fires twice, and both are the repair: the missing `workspaceDir`, and unread files counted as improved. Rule 12 of `DESIGN.md` fires: the gate still builds what it reads itself, and AC-003 and AC-005 prove it
- Deviations: None

## Data Contract, Persisted Data

Not affected.

## Removal, Compatibility

Nothing becomes obsolete except the old numbers in the comment. No dead code found in the touched files. No compatibility path.

Rejected: adding `'../../node_modules'` to the `exclude` list (repairs one symptom; the dev server's allowed folders would stay wrong, F6); compiling less (DEC-002); a computed or per-machine limit (more machinery, and different results per machine).

## Risks

- The program grows with the app. At 6144 MB it can grow by half before the limit, but the 7 GB runners would feel it earlier. The number to watch is in the comment.

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001 | Pass: whole gate run in this nested worktree with items 1 and 2 (84 errors, baseline 84, PASS) |
| UC-002 | Pass: item 1 changes nothing in a standalone clone; the compiler finishes there at 6144 MB. Runner: AC-005 |
| UC-003 | Pass on paper: signal, missing compiler, failed start, non-zero exit without a diagnostic and unknown output all land in `failures` |
| UC-004 | Pass: `failures` is empty, so the lines and the exit stay |
| UC-005 | Pass: resolved workspace unchanged in a standalone clone, for the web and Electron builds |

## Guidance For Implementation

- Reproduce first: `pnpm -C autobyteus-web typecheck` in this worktree aborts. It is installed and prepared; items 1 and 2 turn it green (AC-001).
- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` appear untracked after the gate's prepare step. Never commit them.
- AC-004: `cd autobyteus-web && node --max-old-space-size=4608 node_modules/vue-tsc/bin/vue-tsc.js -p tsconfig.json --noEmit --pretty false`; expect 58 errors and no abort.
- AC-005 needs the pushed ticket branch and `pnpm release:test --ref <branch>` before the merge. It is a build check and publishes nothing; the Task asks for no release. Follow `RELEASE.md` for it, and start it as early as possible, because other teams wait for this merge.
