# Investigation Notes · autobyteus-137 · tracked-imports-timeout

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/tracked-imports-timeout`, branch `codex/tracked-imports-timeout`, created right after `git fetch origin personal` from origin/personal `b2d014b1be6a4b3efd1079093b5bc9690e486171` (includes Round 28). `node_modules` installed in this worktree (frozen lockfile, offline store) for the measurements.
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md, repository `DESIGN.md`, `TESTING.md` (machine load; rule 12; "Fresh-start build"). Precedent: autobyteus-426 (`709617b6eb`, `WHOLE_SOURCE_SCAN_TIMEOUT_MS`).

## Initial Request And Clarifications

- **Task autobyteus-137** (part of 98, base-red tests group (e)), created by /project_task_manager from Round 28's FU-003 (`tickets/done/address-helpers-owner/follow-ups.md`). Its text, as pasted (2026-12-20): direction "a timeout bounded by the scan with the reason stated, or a faster scan; keep the assertions and the untracked-file control case; TESTING.md already lets a test that loads something heavy have its own timeout, so no rule-file change; measure the bound under whole-suite load, not alone". Done when: passes reliably on the base alone and under whole-suite load, merged on personal, verified, cleaned up, follow-ups recorded; no release (#882 hold). The first report (2026-11-18, `tickets/done/list-running-agents/follow-ups.md` FU-003) never got a Task.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **The test.** `S/tests/architecture/others/tracked-imports.test.ts` (66 lines): `runCheck(cwd)` = `spawnSync("python3", [SCRIPT, "--only", "tracked-imports"], { cwd })`. Case 1 (:25–29) runs it on the repository root and expects "Tracked-import check passed." and status 0. Case 2 (:31–65) builds a temporary git repository with an import hidden by an ignore rule, expects status 1 and the named import, then tracks it and expects a pass. Neither case sets a timeout; `S/vitest.config.ts` sets none (vitest default 5000 ms; `pool: "forks"`, `fileParallelism: false`). | Read |
| E2 | **The failure.** Round 28 (IMP-05g): case 1 "Test timed out in 5000ms" at 6032 ms in the suite and 8677 ms alone; the checker itself passed (IMP-05f, zero unresolved imports, 4916 ms). Earlier: 10985 ms on `deacacf948` (`tickets/done/list-running-agents/evidence/IMP-07-tracked-imports.log`). Vitest's timeout counts elapsed time even for a synchronous body (the report comes after `spawnSync` returns). | Evidence logs |
| E3 | **Scan time on this base, alone** (this machine, 10 cores, load ≈ 3): 4492, 3263, 2747 ms (three runs of `python3 scripts/check_repository_artifact_hygiene.py --only tracked-imports`), "Tracked files scanned: 126539". | Run (SD-01) |
| E4 | **Where the time goes** (`scripts/check_repository_artifact_hygiene.py:115–138`, `collect_untracked_imports`): `git ls-files` 0.07 s; 7,533 files selected (`.ts`/`.mts`/`.vue` under the four roots); reading them 1.00 s (54.1 MB); the import regular expressions 1.22 s (static 0.71 s, dynamic 1.32 s when timed separately); 24,521 specifiers. The work is proportional to the scanned code, which grows with the repository. | Profile (SD-01) |
| E5 | **The rules.** TESTING.md rule 12 (`TESTING.md:885–905`): "A `beforeAll` that loads something heavy (a Monaco import) gets its own hook timeout, not the default 10 s … a failure that only a slow machine causes is the test's to fix (Rule 9: find the cause first)". TESTING.md "Machine load" (`:428–441`): "A timing failure under load is the test's to fix (Rule 12)". The cause here is found (E4): a correct, CPU- and I/O-bound scan against a default bound meant for small units. | Read |
| E6 | **The checker is a release input.** `scripts/**` is in TESTING.md "Fresh-start build" "When" list, and the desktop release's "Resolve Release Metadata" job runs `python3 scripts/check_repository_artifact_hygiene.py` (TESTING.md "Fresh-start build" "How"). Changing it needs the fresh-start proof; the test file does not. | Read |
| E7 | **Precedent.** `S/tests/architecture/others/agent-provider-composition-boundaries.test.ts:7–9`: "These read and scan every server source file synchronously (about 2 s alone); the full suite's parallel workers slow that past vitest's default 5 s, so the bound is the work's, not a timing assertion." `const WHOLE_SOURCE_SCAN_TIMEOUT_MS = 30_000;`, passed as the third argument of `it` at :583, :633, :678 (`709617b6eb`, autobyteus-426, 2026-11-07). | Read, git log |
| E8 | **The control case is small:** a temporary repository of 3 files; its two checker runs read only those (no measurement shows it near the default). It keeps the default timeout. | Read |
| E9 | **Whole unit suite on the base** (`vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal --exclude "**/*.integration.test.ts"`, `test:unit`'s arguments, JSON reporter; `forks`, one file at a time; load ≈ 3–4 on 10 cores): 1,278 files, 11,142 tests, 1,186.8 s. The repository case **passed in 2,367 ms**; the control case 78 ms. So with the machine quiet the suite adds nothing; the earlier failures (E2) came with other agents' runs on the machine, the load TESTING.md "Machine load" describes. Eight failures elsewhere, all on this base: NAS-80 (owned elsewhere) and seven app-data-migration registration-order tests broken by `4d4207fb50` (autobyteus-314) → FU-001, sent at once (urgent). | Run (SD-01) |

## Persisted Data And State Facts

- Nothing stored.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Scan timings alone, phase profile, whole-unit-suite run on the base with the case's duration | Evidence only |

## Assumptions, Unknowns And Risks

- The bound must hold on the user's Mac as well; E2's 11 s came from an earlier machine state, and DEC-003 leaves more than five times that margin.

## Requirement Implications

- One test file: one constant, one comment, one argument.

## Notes For Architecture Design

- A test-harness bound, not product code. The pattern exists (E7); this applies it.
