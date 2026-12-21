# Implementation handoff · autobyteus-144 · architecture-scan-bounds

## Test Impact Plan

At `e6f4550264`, before test edits. Base `origin/personal` at `2e9eb4e7d2`. S = `autobyteus-server-ts`; APC and AFB are its agent-provider-composition and application-framework boundary tests. [IMP-00](evidence/IMP-00-impact.log) lists scope and tracked caller search; [SD-01](evidence/SD-01-classify.tsv) and [AR-02](evidence/AR-02-files-read-per-case.txt) classify the scans.

- **Update** 27 whole-root cases in nine files in the catalog's `others` architecture group. One test helper supplies their shared third argument. The two old timeout constants, superseded comments and 30 uncalled declarations go; no reachable assertion, case name, skip or filter changes. AC-001/004/005: inspect every case against base and check grep, names, bounds, diff and unchanged rule files.
- **Keep** all other architecture cases. The narrower walks, fixture case, packaging hook and codegen subprocess do different work. No outside code calls the removed declarations; only this group imports the helper. No product behavior, test setup, client, API or policy changes reach other groups.
- **Exercise** the whole architecture suite with `--testTimeout=1000 --maxWorkers=1` (AC-002), and `pnpm -C autobyteus-server-ts test:unit` at normal load (AC-003), alone. Compare failures to the [base measurements](evidence/SD-02-durations.md). No generated load. AC-004: compare raw test diagnostics and check unused locals and parameters in every touched file, server and web type gates, cycles and repository checks. No E2E, live or product behavior affected.

IR-002 plan addition (SR-004): only the two stale entries may leave the test baseline. AC-006 adds a clean-clone frozen install and both typechecks; no additional feature groups.

## IR-002 · Ready for independent Code Review

- Branch `codex/architecture-scan-bounds`, base `origin/personal` at `2e9eb4e7d2`. [Requirements](requirements-doc.md) SR-001/003/004 approved; [design](design-spec.md) SR-002/003/004; [investigation E1–E13](investigation-notes.md), [history](solution-revision-record.md), [solution handoff](solution-handoff.md). [Architecture review](design-review-report.md) and [rounds 1–3](architecture-review-revision-record.md): AR-001–003 resolved by SR-003. The only Low note (AR-004) following ARCH-REV-003 Pass 9.94/10 at `864ffeeed5` is addressed by wording-only SR-005 `b5336d420f`.
- [IR-001](implementation-revision-record.md) plan `7a6b65aab0`, tests `6f0988be1b` (+44/−423). DI-001 at `63bac03b7f` resolved by SR-004 `26a3b2d4eb`. IR-002 adds only the shrink-only baseline commit `4bb7fc5d66` (−2). No other file changed outside ticket records. CRR, API-REV and DR N/A.
- **Small / Low confirmed** per design classification: ten test files plus the generated test diagnostic baseline, no production or behavior change. Independent Code Review required by the standing rule. Direct-route self-review N/A. No further design escalation. No base merge.

### Behavior trace and removal check

| ID | Change and preservation | Evidence |
| --- | --- | --- |
| UC-001 · REQ-002/004 | Nine files in S/tests/architecture/others now pass the same third argument on exactly 27 whole-root scans, including the short early-filtered walks. The other 59 cases retain their bounds or the default. Fixture `30_000`, packaging hook `120_000`, web codegen `180_000` unchanged. | IMP-03: grep and TypeScript comparison of titles, order, calls and body text across all 86 cases. IMP-07/08: one-second default and unmodified package defaults respectively. |
| UC-002 · REQ-001/003 | S/tests/helpers/whole-tree-scan-timeout.ts is the sole owner of `WHOLE_TREE_SCAN_TIMEOUT_MS = 60_000`. It documents the measured work. No imports, second definition, alias, Vitest config edit or earlier local number retained for a whole-tree scan. | IMP-03: 27 uses, 9 imports, three unrelated numeric limits. |
| REQ-005 · DI-001 | Removed the uncalled 22 APC and 8 AFB declarations, the two local timeout definitions and their comments, and the stale AFB timing comment. Three textual `expect` calls disappear only inside the unreachable `sr013RequiredObjectProperty`; no running check changed. Generated baseline drops 4 APC and 1 AFB error, no other entries. | IMP-00/03/05/06/09/10. The optional unused-name check is clean on all ten files. |

**Health and scope.** Scan cost grows with the repository, so the case owns a limit rather than asserting speed or loosening a global default. The measurements and files-read probe support the reviewed classification. No new cache, compatibility shim, policy change, shared mutable state or dead code. No deviation from the revised scope. No production source-size pressure; the large deletions are test-only. Persisted data **Not Affected** (design Data Contract); rendered UI **Not Applicable**. No release, version, tag or publication.

**Limitations.** The 60 s setting fails a slow synchronous scan once it returns; it cannot interrupt a scan that never returns. Timings are from one host, with normal load, not a stress simulation. The change does not speed up scans. [FU-001/002](follow-ups.md) cover a separate cache investigation and the [proposed TESTING.md sentence](testing-md-proposal.md). Forward the proposal to the Project Task Manager with the receipt via Solution Designer, not into the rule file.

## Checks run

| ID · commit | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-00 · e6f4550264 | Catalog and cross-layer names, including gated suites | [Impact](evidence/IMP-00-impact.log): only APC, AFB and tracked-imports reference the listed names. |
| IMP-01 · e6f4550264 | Frozen install without scripts; server Prisma generate, prepare:shared | [Pass](evidence/IMP-01-setup.excerpt.log), three exits 0. |
| IMP-02 · e6f4550264, base code 2e9eb4e7d2 | AC-004 · server `tsc -p tsconfig.tests.json --noEmit --pretty false` | [Expected diagnostic baseline](evidence/IMP-02-base.excerpt.log): 845 in 274, of which 4 APC and 1 AFB. |
| IMP-03 · 6f0988be1b | AC-001, scope of AC-004, AC-005 · grep, AST compare to base, path check | [Pass](evidence/IMP-03-bounds.log): 27 bounds, 9 imports, three unrelated limits preserved. Same calls, titles and body text for all 86 cases. At this commit only the 10 approved test files; final diff adds only the generated baseline (IMP-05). No rule edits. |
| IMP-04 · 6f0988be1b | AC-004 · `pnpm -C autobyteus-server-ts typecheck` | [Fail](evidence/IMP-04-typecheck.excerpt.log), exit 1 solely because the baseline is stale: 0 production, 840 test errors in 272 files. |
| IMP-05 · b5336d420f → 4bb7fc5d66 | AC-004 · `pnpm -C autobyteus-server-ts typecheck:update-baseline` and exact byte comparison | [Pass](evidence/IMP-05-typecheck.excerpt.log): wrote 840 in 272, removing only the APC and AFB entries. |
| IMP-06 · 4bb7fc5d66 | AC-004 · `pnpm -C autobyteus-server-ts typecheck` | [Pass](evidence/IMP-06-typecheck.excerpt.log): 0 production; tests 840 in 272 at the new baseline, gate exit 0. |
| IMP-07 · 4bb7fc5d66 | AC-002/004 · S Vitest `tests/architecture --testTimeout=1000 --maxWorkers=1 --no-watch --reporter=verbose` alone | [85 passed, 1 failed](evidence/IMP-07-suite.excerpt.log), no timeouts. Only NAS-80 (827 B, known on base). APC and AFB 39/39; AFB-001–005 took 1,716 ms. |
| IMP-08 · 4bb7fc5d66 | AC-003/004 · `pnpm -C autobyteus-server-ts test:unit --reporter=verbose` alone, package defaults | [11,178 passed, 15 skipped, 8 failed](evidence/IMP-08-suite.excerpt.log) of 11,201 in 1,188 s. Exactly M3's eight known failures (827 B/C), no test or hook timeout. All 39 APC/AFB cases passed. |
| IMP-09 · 4bb7fc5d66 | AC-004 · raw server tests `tsc --noEmit` vs IMP-02 | [Pass](evidence/IMP-09-delta.excerpt.log): only five diagnostics gone, remaining 840 byte-identical. Raw compiler exit 2 expected, not the package gate. |
| IMP-10 · 4bb7fc5d66 | AC-004 · add `--noUnusedLocals --noUnusedParameters`, filter to the ten touched files | [Pass for scope](evidence/IMP-10-unused.excerpt.log): 0 touched-file diagnostics. Optional strict probe, not a package gate. |
| IMP-11 · 4bb7fc5d66 | `pnpm check:module-cycles --ticket` | [Pass](evidence/IMP-11-cycles.log), target origin/personal and base 2e9eb4e7d2. 76/220/254 pairs; none new or removed, review: no finding. |
| IMP-12 · 4bb7fc5d66 | Catalog, licensing, artifact hygiene, secrets from base | [Pass](evidence/IMP-12-cheap-gates.log): four exits 0. |
| IMP-13 · 4bb7fc5d66 | AC-006 · new `git clone --no-local`, `pnpm install --frozen-lockfile`, then both typechecks | [Install](evidence/IMP-13a-frozen.excerpt.log), [server](evidence/IMP-13b-typecheck.excerpt.log) and [web](evidence/IMP-13c-typecheck.excerpt.log) passed. Production 0; tests at 840 in 272 and 85 in 35 respectively. |
| IMP-14 · 4bb7fc5d66 | Web boundary, localization boundary and literal audit on same clone | [Pass](evidence/IMP-14-web-guards.log) · all three, zero unresolved findings. |

Checks ran serially on Linux arm64, Node 22.23.5, pnpm 10.28.2, Vitest 4.1.12. `iso` means an empty inherited environment, scratch HOME and TMPDIR, offline Corepack and private loopback. Full local excerpt sources: `/tmp/imp-144-xRZbj7pO`. No artificial load. Only the test baseline triggers DESIGN.md Rule 12: TESTING.md requires a frozen install and both typechecks from a fresh clone for a shrink; no packaging required. No runtime application, real data, live-provider, API/E2E or unrelated integration runs. No schema or contract change. Not API/E2E sign-off: downstream roles should reuse unchanged results. Never stage untracked build outputs.
