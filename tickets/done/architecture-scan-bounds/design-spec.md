# Design Spec · autobyteus-144 · architecture-scan-bounds

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, revised SR-003 and SR-004 (UC-001–002, REQ-001–005, AC-001–006). Task autobyteus-144.
- Evidence: investigation-notes.md E1–E13. Design: SR-002, revised SR-003 (ARCH-REV-001 AR-001–003) and SR-004 (IR-001 DI-001), 2026-12-21 UTC, Solution Designer.
- Authorities: `DESIGN.md`, `TESTING.md` (Rule 12: "a failure that only a slow machine causes is the test's to fix"), ticket-scope.md.

## Current-State Read

- 27 architecture cases read a whole source root synchronously (E4).
- 21 of them run under vitest's 5 s default.
- The other 6 carry four local forms of the same idea (E3):
  - APC `WHOLE_SOURCE_SCAN_TIMEOUT_MS = 30_000` (on 3 cases);
  - AFB bare `30_000` (:1736, with a comment whose fact is wrong) and bare `15_000` (:2818);
  - tracked-imports `REPOSITORY_SCAN_TIMEOUT_MS = 60_000`.
- Two of the touched files hold 30 declarations nothing calls, 386 lines: 22 in APC and 8 in AFB. Their last callers went in `37d05c7f71` (E11).
- At normal load the slowest case is already at 4.8 s (E6). A loaded round has run one at 18 s (E1).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 10 test files: 44+/35− for the bounds (`evidence/SD-00-trial.diff`), the helper comment wording below, the AFB :1735 comment (−1), and 386− of uncalled declarations in 2 of those files (`evidence/AR-01-dead-declarations.diff`).
- **architectural_risk: Low.** Tests only. One new test helper constant. No case body changes and no assertion that runs changes; the removed code is called by nothing.
- **Route:** Small/Low matches the direct rule. The user's standing rule requires the Architecture Reviewer first, then an independent code review.

## Intended Change

1. **New file** `autobyteus-server-ts/tests/helpers/whole-tree-scan-timeout.ts`, exactly:

```ts
/**
 * The per-case bound of an architecture test that reads a whole source tree synchronously (a package's `src` or
 * `tests`, the web app, the repository). Its work grows with the repository and slows with the machine's load, past
 * vitest's default 5 s, so the bound belongs to the work; it is not a timing assertion. Measured: the slowest such case
 * 4.3 s alone and 4.8 s in the full unit run (autobyteus-144, 2026-12-21); the repository scan 3–11 s alone
 * (autobyteus-137); one case 1.7 s alone and 18 s in a loaded round (autobyteus-142).
 */
export const WHOLE_TREE_SCAN_TIMEOUT_MS = 60_000;
```

2. **Each of the 9 files** below imports the constant with the files' existing relative style:

```ts
import { WHOLE_TREE_SCAN_TIMEOUT_MS } from "../../helpers/whole-tree-scan-timeout.js";
```

   Place it after the existing imports. On each listed case the closing `});` of its `it(...)` becomes `}, WHOLE_TREE_SCAN_TIMEOUT_MS);`. Where a bound already exists, it is replaced.

   Line numbers are the `it(` lines on base `2e9eb4e7d2`. Durations are M2 (base, alone) / M3 (base, full run at normal load) in ms, from `evidence/SD-02-durations.md`.

| File (`tests/architecture/others/`) | Case lines | Bound on base | Slowest M2 / M3 | Other change |
| --- | --- | --- | --- | --- |
| `agent-provider-composition-boundaries.test.ts` | 457, 507, 520, 532, 551, 569, 584, 635, 680, 705 | 569/584/635: `WHOLE_SOURCE_SCAN_TIMEOUT_MS` (30 s); others none | 4,345 / 4,811 (:569); fastest :507 119 / 132 | Remove the local `WHOLE_SOURCE_SCAN_TIMEOUT_MS` and its two comment lines. Leave no double blank line. |
| `application-framework-boundaries.test.ts` | 1716 (AFB-001–005), 1736, 2573, 2762, 2818, 2854 | 1736: `30_000`; 2818: `15_000`; others none | 2,803 / 3,147 (:1736); :1716 1,896 / 2,167 | Remove the comment line above :1736 (base :1735, "Scans the whole source tree: well under a second alone…"); the helper's comment now carries the reason. |
| `application-computers-dependency-rules.test.ts` | 45, 52, 59 | none | 319 / 185 | — |
| `app-data-migration-boundaries.test.ts` | 117, 121 | none | 1,346 / 1,340 (:117) | — |
| `node-access-boundaries.test.ts` | 74, 90 | none | 857 / 960 (:90, NAS-80, fails on its assertion) | — |
| `runtime-labels-source-check.test.ts` | 25 | none | 1,768 / 1,650 | — |
| `person-profile-boundaries.test.ts` | 25 | none | 496 / 482 | — |
| `application-database-opens.test.ts` | 54 | none | 437 / 391 | — |
| `tracked-imports.test.ts` | 29 | `REPOSITORY_SCAN_TIMEOUT_MS` (60 s) | 2,545 / 2,705 | Remove the local constant and its three comment lines. Their facts (3–11 s alone) move into the helper's comment. |

   Per-case numbers for all 86 cases are in `evidence/SD-02-durations.md`. They do not decide which cases get the bound; the kind of work does. A case that walks a whole root but filters early (APC :507, the application-computers cases, 106–319 ms) does the same growing traversal and gets the same bound, so a new case of that kind has one rule to follow.

3. **Remove the uncalled declarations** of the two touched files that hold them (E11; requirements REQ-005), each with its leading comment. `evidence/AR-01-dead-declarations.diff` (386−) removes exactly these and applies on top of SD-00.
   - `agent-provider-composition-boundaries.test.ts`, 22: `AGENT_MANAGER_TESTS`, `AGENT_RUN_TESTS`, `ROOT_TEAM_RUN_TESTS`, `AGENT_RUN_SERVICE_TESTS`, `MIXED_MANAGER_TESTS`, `MIXED_BACKEND_FACTORY_TESTS`, `MIXED_HANDLE_TESTS`, `AGENT_TEAM_MANAGER_CONSTRUCTION_TESTS`, `AGENT_TEAM_MANAGER_INITIALIZATION_TESTS`, `requiredTeamBackendFactoryInitializer`, `agentTeamManagerOccurrences`, `validateSyntheticDeactivator`, `validateSyntheticFactoryOptions`, `validateSyntheticTeamManagerOptions`, `validateSyntheticAgentManagerOptions`, `AGENT_MANAGER_FIELDS`, `AGENT_TEAM_MANAGER_FIELDS`, `hasExplicitObjectProperties`, `requiredDeactivatorInitializer`, `requiredFactoryCallbackInitializer`, `isExplicitFactoryCallback`, `agentTeamManagerOccurrencesFromSource`.
   - `application-framework-boundaries.test.ts`, 8: `sr013NewOccurrences`, `sr013BuilderCalls`, `sr013OccurrencePaths`, `sr013RequiredObjectProperty`, `Sr013AstOccurrence`, `sr013SourceFiles`, `sr013RelativePath`, `sr013UnwrapExpression`.
   - Imports that only these used go too, if `tsc --noUnusedLocals` shows any after the removal. The architecture review found none beyond the list.
   - Leave no double blank line. With both diffs applied, AFB has one (the fixed-point removal); APC has none.

4. **Unchanged** (E4):
   - subfolder walks (AFB :2383, :2900, :2915, :2927, :2937; projects-boundaries; user-file-replies; agent-tool-result-boundaries; application-agent-addressing-boundaries; node-access :52, :62; e2e-node-credential-paths);
   - the fixture-repository case AFB :2285 (`30_000`, 51 ms);
   - web-generated-graphql-current (`180_000`, codegen spawn);
   - server-package-contents `beforeAll` (`120_000`).

## Change Scope (Mandatory)

- `autobyteus-server-ts/tests/helpers/whole-tree-scan-timeout.ts` (new) and the 9 files above: bounds, imports, the removed constants and comment, and in APC and AFB the 30 uncalled declarations.
- `autobyteus-server-ts/typecheck-baseline.json`: only the APC (4) and AFB (1) entries are dropped. The file is generated by `pnpm -C autobyteus-server-ts typecheck:update-baseline` and committed on its own (E12).
- Nothing else.
- Out: production code, vitest config, any case body or assertion that runs, rule files.

## Use Cases And Production Paths (Mandatory)

- No production path. UC-001 and UC-002 are test-run behavior (requirements-doc.md).

## Task Design Health Assessment (Mandatory)

- The fix replaces four local, inconsistent bounds with one owned constant whose comment carries the reason and the measurement. That is the "one owner" shape: a new whole-tree case imports it rather than inventing a fifth form.
- **Why 60 s:**
  - the worst observed case is 18 s under load (E1), so 60 s leaves more than 3× margin;
  - a scan that finishes past it still fails within about a minute (a case that never returns cannot be interrupted at any bound, E13);
  - autobyteus-137 already chose the same value for the repository scan.
- **Why not 30 s** (the APC/AFB value): 18 s observed leaves less than 2× margin, and the work grows with the repository.

## Ownership Overlap Check · Reuse Check · Dependency Rules

- `tests/helpers/` is the server's folder of shared test helpers (unit, integration and e2e tests import from it). No architecture test imports from it on base; these 9 are the first. No new folder.
- Nearest neighbour: `tests/helpers/os-latency-under-load.ts`. It owns wait limits for latency that belongs to the operating system (file events, folder watchers closing) and says only tests that wait for such latency use them. A whole-tree scan is CPU-bound work of the test itself, and its limit is measured on a different basis, so it is a separate owner in its own file rather than a fifth constant there.
- No other constant for this purpose exists (`grep TIMEOUT_MS tests/architecture` showed only the two local ones being removed).
- The helper imports nothing.

## Interface Boundary Mapping / Check · Empty Indirection Check · Folder Boundary Check

- One exported number. It is not a wrapper or indirection, and it is used by 9 files.

## Legacy Removal Policy / Removal Plan (Mandatory)

- The two local constants and the two bare numbers are removed in this change, not kept beside the new one, and so are the comments that explained them.
- Whole-file check of the 10 touched files: the 30 uncalled declarations in APC and AFB are removed (step 3). The other 8 files have none, and no file has a write-only property (E11).

## Backward-Compatibility Rejection Log (Mandatory)

- No alias: `WHOLE_SOURCE_SCAN_TIMEOUT_MS` and `REPOSITORY_SCAN_TIMEOUT_MS` are not re-exported.

## Change / Refactor Sequence

1. Add the helper file with the exact text in step 1.
2. Apply the bounds and imports. `git apply tickets/in-progress/architecture-scan-bounds/evidence/SD-00-trial.diff` produces exactly this. Afterwards, replace the helper's doc comment with the step 1 text: the trial's comment omits the autobyteus-137 fact. Remove the AFB :1735 comment line.
3. Remove the uncalled declarations: `git apply tickets/in-progress/architecture-scan-bounds/evidence/AR-01-dead-declarations.diff` (verified to apply after step 2). Then tidy the blank lines, and run `tsc --noUnusedLocals` on the two files to confirm nothing more became unused.
4. Shrink the typecheck baseline: `pnpm -C autobyteus-server-ts typecheck:update-baseline`, and commit `typecheck-baseline.json` alone. The diff must drop only the APC and AFB entries; anything else means the set changed, so stop and report. Then `pnpm -C autobyteus-server-ts typecheck` exits 0.
5. Checks (AC-001–AC-006), one heavy run at a time. AC-006 runs on a fresh clone of the branch: `pnpm install --frozen-lockfile`, then the server and web typechecks. No packaging.

## DESIGN.md Rule 12 Obligations

- Triggered by `typecheck-baseline.json`, a build input (TESTING.md "Fresh-start build"). The change only shrinks it, so the rule asks only for the typecheck gate on a fresh clone (`pnpm install --frozen-lockfile`, then both typechecks), not the packaging (AC-006). No package and no other build input changes.

## Key Tradeoffs / Risks

- **A bound does not make the suite faster.** About 60 s of the architecture suite alone is repeated per-case parsing (E8). Recorded as FU-001, not urgent.
- **A slow scan that finishes** after 60 s fails; before, it failed after 5 s. Accepted: such a scan is rare, and a false timeout costs a full re-check each round. A case that never returns is not changed by this: vitest cannot interrupt a synchronous case at any bound (E13).
- **The classification is by code reading** (SD-01). It is confirmed by the review's files-read probe (AR-02) and by M6: with a 1 s default, only bound cases exceed it.

## Design Walk (Mandatory)

- UC-001: in M6 (trial at 1 s) no case times out. In M5 (trial, full run at normal load) only the 8 known failures occur. On base at 1 s the count of timeouts depends on the run (6 in M7; 0 and 1 in the review's runs), so it is contrast only.
- UC-002: after the change, the AC-001 grep shows one name for this bound across `tests/architecture`.

## Guidance For Implementation

- From `autobyteus-server-ts`: `pnpm exec prisma generate && pnpm prepare:shared` (done in this worktree), then `pnpm -C autobyteus-server-ts typecheck` (the gate; it fails on a lower count until the baseline is shrunk, step 4). Baseline: production 0; tests 845 in 274 on base. After the removal, expect 840 in 272: the 5 errors that go were inside the dead code, and the remaining set is otherwise identical.
- AC-002: `pnpm exec vitest run tests/architecture --testTimeout=1000 --maxWorkers=1`. `web-generated-graphql-current` spawns `pnpm`, so put `pnpm` on `PATH` (here `PATH=/tmp/pnpmbin:$PATH`).
- AC-003: `pnpm test:unit` alone, about 20 minutes. Check `uptime` first.
- vitest's JSON reporter hides the timeout message: read the default reporter's output.
- Known failures, record only: NAS-80 (Mac autobyteus-827 B); the seven app-data-migration registration-order tests (827 C).
- No user nodes or real data. No release, publish, version or tag.
- Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
- Never commit `dist/`: stage by path.
