# Implementation handoff · autobyteus-144 · architecture-scan-bounds

## Test Impact Plan

At `e6f4550264`, before test edits. Base `origin/personal` at `2e9eb4e7d2`. S = `autobyteus-server-ts`; APC and AFB are its agent-provider-composition and application-framework boundary tests. [IMP-00](evidence/IMP-00-impact.log) lists scope and tracked caller search; [SD-01](evidence/SD-01-classify.tsv) and [AR-02](evidence/AR-02-files-read-per-case.txt) classify the scans.

- **Update** 27 whole-root cases in nine files in the catalog's `others` architecture group. One test helper supplies their shared third argument. The two old timeout constants, superseded comments and 30 uncalled declarations go; no reachable assertion, case name, skip or filter changes. AC-001/004/005: inspect every case against base and check grep, names, bounds, diff and unchanged rule files.
- **Keep** all other architecture cases. The narrower walks, fixture case, packaging hook and codegen subprocess do different work. No outside code calls the removed declarations; only this group imports the helper. No product behavior, test setup, client, API or policy changes reach other groups.
- **Exercise** the whole architecture suite with `--testTimeout=1000 --maxWorkers=1` (AC-002), and `pnpm -C autobyteus-server-ts test:unit` at normal load (AC-003), alone. Compare failures to the [base measurements](evidence/SD-02-durations.md). No generated load. AC-004: compare raw test diagnostics and check unused locals and parameters in every touched file, server and web type gates, cycles and repository checks. No E2E, live or product behavior affected.

## IR-001 · Design Impact DI-001 · baseline update missing from Change Scope

- [Requirements](requirements-doc.md) SR-001/003 approved, [design](design-spec.md) SR-002/003, [investigation E1–E11](investigation-notes.md), [solution history](solution-revision-record.md), [handoff](solution-handoff.md). [Architecture review](design-review-report.md) ARCH-REV-002 Pass 10/10 at `e6f4550264` after AR-001–003 resolved by `06c0b5c700` ([history](architecture-review-revision-record.md)). [Implementation history](implementation-revision-record.md). CRR, API-REV and DR N/A.
- **Small / Low** as designed (tests only). `codex/architecture-scan-bounds` at base `2e9eb4e7d2`, plan `7a6b65aab0`, tests `6f0988be1b` (+44/−423). No base merge.
- UC-001/002, REQ-001–005: applied the exact step 1 helper and SD-00 changes in the nine architecture files. Removed the stale AFB comment, applied AR-01 and removed the extra blank line. No remaining caller of the removed declarations. [IMP-03](evidence/IMP-03-bounds.log) verifies the signed-off 27 changes, 59 untouched cases and 30 dead declarations. Only the three unreachable `expect` calls in `sr013RequiredObjectProperty` were deleted. No compatibility path, global timeout, production change or new shared test setup. No persisted data or rendered frontend affected. Size guardrails: test files only.
- **DI-001 · AC-004.** The count falls to 840 test errors in 272 files exactly as designed. But [the actual gate](evidence/IMP-04-typecheck.excerpt.log) **fails** on a lower count too. The checked-in server baseline still lists APC (4) and AFB (1). See TESTING.md:42 and `scripts/typecheck-gate/run-typecheck-gate.mjs:136–139`. The current ten-path Change Scope does not permit the needed baseline update. This is not a request to change the gate or to increase a limit.
- **Decision requested:** allow S/typecheck-baseline.json to shrink in a separate commit by running `pnpm -C autobyteus-server-ts typecheck:update-baseline`. Require exactly the removal of those two entries; no TESTING.md, rule or gate-script edit. Revise the design's Rule 12 section: TESTING.md:340,354–356 requires a fresh clone, frozen install and both typechecks for this shrink, not packaging. No baseline edit made pending this decision.
- **Wording only:** a 60 s Vitest bound detects a synchronous scan that *returns* over time. It cannot interrupt work that never returns (e.g. `spawnSync` in tracked-imports). See [autobyteus-137 SR-003](../../done/tracked-imports-timeout/solution-revision-record.md). This corrects the risk description, not the helper or cases. [FU-001/002](follow-ups.md) stay separate.

## Checks run

| ID · commit | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-00 · e6f4550264 | Catalog and cross-layer names, including gated suites | [Impact](evidence/IMP-00-impact.log): only APC, AFB and tracked-imports reference the listed names. |
| IMP-01 · e6f4550264 | Frozen install without scripts; server Prisma generate, prepare:shared | [Pass](evidence/IMP-01-setup.excerpt.log), three exits 0. |
| IMP-02 · e6f4550264, base code 2e9eb4e7d2 | AC-004 · server `tsc -p tsconfig.tests.json --noEmit --pretty false` | [Expected diagnostic baseline](evidence/IMP-02-base.excerpt.log): 845 in 274, of which 4 APC and 1 AFB. |
| IMP-03 · 6f0988be1b | AC-001, scope of AC-004, AC-005 · grep, AST compare to base, path check | [Pass](evidence/IMP-03-bounds.log): 27 bounds, 9 imports, three unrelated limits preserved. Same calls, titles and body text for all 86 cases. Only the 10 approved files; no rule edits. |
| IMP-04 · 6f0988be1b | AC-004 · `pnpm -C autobyteus-server-ts typecheck` | [Fail](evidence/IMP-04-typecheck.excerpt.log), exit 1 solely because the baseline is stale: 0 production, 840 test errors in 272 files. |

Linux arm64, Node 22.23.5, pnpm 10.28.2, one heavy job at a time; `iso` = clean environment, scratch HOME/TMPDIR, private loopback, Corepack offline. No user nodes or real data. Candidate suites, remaining diagnostic comparison and gates not run this round; DI-001 goes to Solution Designer first. Independent Code Review still required. No release.
