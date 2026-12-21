# Design Spec · autobyteus-144 · architecture-scan-bounds

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–004, AC-001–005). Task autobyteus-144.
- Evidence: investigation-notes.md E1–E10. Design: SR-002, 2026-12-21 UTC, Solution Designer.
- Authorities: `DESIGN.md`, `TESTING.md` (Rule 12: "a failure that only a slow machine causes is the test's to fix"), ticket-scope.md.

## Current-State Read

- 27 architecture cases read a whole source root synchronously (E4).
- 23 of them run under vitest's 5 s default.
- The other 4 carry three local forms of the same idea (E3):
  - APC `WHOLE_SOURCE_SCAN_TIMEOUT_MS = 30_000` (on 3 cases);
  - AFB bare `30_000` and bare `15_000`;
  - tracked-imports `REPOSITORY_SCAN_TIMEOUT_MS = 60_000`.
- At normal load the slowest case is already at 4.8 s (E6). A loaded round has run one at 18 s (E1).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 10 test files, 44+/35− (`evidence/SD-00-trial.diff`), plus the helper comment wording below.
- **architectural_risk: Low.** Tests only. One new test helper constant. No case body or assertion changes.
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
| `application-framework-boundaries.test.ts` | 1716 (AFB-001–005), 1736, 2573, 2762, 2818, 2854 | 1736: `30_000`; 2818: `15_000`; others none | 2,803 / 3,147 (:1736); :1716 1,896 / 2,167 | — |
| `application-computers-dependency-rules.test.ts` | 45, 52, 59 | none | 319 / 185 | — |
| `app-data-migration-boundaries.test.ts` | 117, 121 | none | 1,346 / 1,340 (:117) | — |
| `node-access-boundaries.test.ts` | 74, 90 | none | 857 / 960 (:90, NAS-80, fails on its assertion) | — |
| `runtime-labels-source-check.test.ts` | 25 | none | 1,768 / 1,650 | — |
| `person-profile-boundaries.test.ts` | 25 | none | 496 / 482 | — |
| `application-database-opens.test.ts` | 54 | none | 437 / 391 | — |
| `tracked-imports.test.ts` | 29 | `REPOSITORY_SCAN_TIMEOUT_MS` (60 s) | 2,545 / 2,705 | Remove the local constant and its three comment lines. Their facts (3–11 s alone) move into the helper's comment. |

   Per-case numbers for all 86 cases are in `evidence/SD-02-durations.md`. They do not decide which cases get the bound; the kind of work does. A case that walks a whole root but filters early (APC :507, the application-computers cases, 106–319 ms) does the same growing traversal and gets the same bound, so a new case of that kind has one rule to follow.

3. **Unchanged** (E4):
   - subfolder walks (AFB :2383, :2900, :2915, :2927, :2937; projects-boundaries; user-file-replies; agent-tool-result-boundaries; application-agent-addressing-boundaries; node-access :52, :62; e2e-node-credential-paths);
   - the fixture-repository case AFB :2285 (`30_000`, 51 ms);
   - web-generated-graphql-current (`180_000`, codegen spawn);
   - server-package-contents `beforeAll` (`120_000`).

## Change Scope (Mandatory)

- `autobyteus-server-ts/tests/helpers/whole-tree-scan-timeout.ts` (new) and the 9 files above. Nothing else.
- Out: production code, vitest config, any case body or assertion, rule files.

## Use Cases And Production Paths (Mandatory)

- No production path. UC-001 and UC-002 are test-run behavior (requirements-doc.md).

## Task Design Health Assessment (Mandatory)

- The fix replaces four local, inconsistent bounds with one owned constant whose comment carries the reason and the measurement. That is the "one owner" shape: a new whole-tree case imports it rather than inventing a fifth form.
- **Why 60 s:**
  - the worst observed case is 18 s under load (E1), so 60 s leaves more than 3× margin;
  - it ends a real hang within a minute;
  - autobyteus-137 already chose the same value for the repository scan.
- **Why not 30 s** (the APC/AFB value): 18 s observed leaves less than 2× margin, and the work grows with the repository.

## Ownership Overlap Check · Reuse Check · Dependency Rules

- `tests/helpers/` already holds shared test helpers imported by architecture tests the same way. No new folder.
- No other constant for this purpose exists (`grep TIMEOUT_MS tests/` showed only the two local ones being removed).
- The helper imports nothing.

## Interface Boundary Mapping / Check · Empty Indirection Check · Folder Boundary Check

- One exported number. It is not a wrapper or indirection, and it is used by 9 files.

## Legacy Removal Policy / Removal Plan (Mandatory)

- The two local constants and the two bare numbers are removed in this change, not kept beside the new one.

## Backward-Compatibility Rejection Log (Mandatory)

- No alias: `WHOLE_SOURCE_SCAN_TIMEOUT_MS` and `REPOSITORY_SCAN_TIMEOUT_MS` are not re-exported.

## Change / Refactor Sequence

1. Add the helper file with the exact text in step 1.
2. Apply the bounds and imports. `git apply tickets/in-progress/architecture-scan-bounds/evidence/SD-00-trial.diff` produces exactly this. Afterwards, replace the helper's doc comment with the step 1 text: the trial's comment omits the autobyteus-137 fact.
3. Checks (AC-001–AC-005), one heavy run at a time.

## DESIGN.md Rule 12 Obligations

- Not triggered: no build input, no package, no fresh-start path.

## Key Tradeoffs / Risks

- **A bound does not make the suite faster.** About 60 s of the architecture suite alone is repeated per-case parsing (E8). Recorded as FU-001, not urgent.
- **A real hang** in a whole-tree case now takes up to 60 s to fail instead of 5 s. Accepted: a hang is rare, and a false timeout costs a full re-check each round.
- **The classification is by code reading** (SD-01), confirmed by M6/M7: with a 1 s default, only bound cases exceed it.

## Design Walk (Mandatory)

- UC-001: in M7 (base at 1 s), 6 whole-tree cases time out; in M6 (trial at 1 s), none do. In M5 (trial, full run at normal load), only the 8 known failures.
- UC-002: after the change, the AC-001 grep shows one name for this bound across `tests/architecture`.

## Guidance For Implementation

- From `autobyteus-server-ts`: `pnpm exec prisma generate && pnpm prepare:shared` (done in this worktree), then `node ./scripts/typecheck.mjs`. Baseline: production 0; tests 845 in 274.
- AC-002: `pnpm exec vitest run tests/architecture --testTimeout=1000 --maxWorkers=1`. `web-generated-graphql-current` spawns `pnpm`, so put `pnpm` on `PATH` (here `PATH=/tmp/pnpmbin:$PATH`).
- AC-003: `pnpm test:unit` alone, about 20 minutes. Check `uptime` first.
- vitest's JSON reporter hides the timeout message: read the default reporter's output.
- Known failures, record only: NAS-80 (Mac autobyteus-827 B); the seven app-data-migration registration-order tests (827 C).
- No user nodes or real data. No release, publish, version or tag.
- Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
- Never commit `dist/`: stage by path.
