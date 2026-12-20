# Implementation handoff · autobyteus-137 · tracked-imports-timeout

## Test Impact Plan · before editing

S = `autobyteus-server-ts`. Read repository and S instructions, DESIGN.md rules 11–12, TESTING.md test selection, machine load, isolation and rule 12, and TEST-CATALOG.md (unchanged since autobyteus-136). At `167906a658` the diff against `b2d014b1be` contains only ticket records. `pnpm test-catalog:files others` includes `S/tests/architecture/others/tracked-imports.test.ts`. Searched across tests for the case and checker; inspected the two cases, global settings and E7's file-local precedent.
- **AC-001 / UC-001,002:** compare the exact test text with the base after removing only the local constant/comment and third argument. Keep the synchronous Python command, both cases' assertions and the ignored-file control's default limit. No process timeout (SR-003 option a).
- **AC-002,004 / UC-001:** keep both cases in three consecutive runs, measuring each scan. Historical false reds and their phase diagnosis are in [E2–4](investigation-notes.md) and [SD-01](evidence/SD-01-measure.log); do not generate load. Use a temporary 1 ms mutation only on the scan case to check that the bound is active, then verify exact restoration. No duplicate test needed.
- **AC-003 / UC-001,002:** `pnpm -C S test:unit` with default file scheduling, one heavy job at a time; the explicit whole-suite requirement checks real suite load. Measure the actual case, not the file total; compare failure identities with SD-01. Keep the control because it proves the checker detects a real untracked import, then accepts it after tracking.
- **Project checks:** typechecks, catalog, licensing, artifact hygiene, cycle and secret gates. No runtime, shared harness, checker, script, dependency, contract or frontend change. No new API, E2E, build-only, conversation-order or live-provider coverage required for this local test setting. Use scratch data only.

## Current implementation · IR-001

- Initial implementation; [revision record](implementation-revision-record.md). Worktree `/home/autobyteus/workspace/.codex/worktrees/tracked-imports-timeout`, branch `codex/tracked-imports-timeout`, base `origin/personal` `b2d014b1be`. [Requirements](requirements-doc.md) approved SR-001; [investigation](investigation-notes.md) E1–9, [design](design-spec.md) SR-002, [history](solution-revision-record.md) SR-001–003, [solution handoff](solution-handoff.md), [baseline evidence](evidence/SD-01-measure.log).
- [Architecture review](design-review-report.md) ARCH-REV-001 [Pass 9.92](architecture-review-revision-record.md) at `d7f44ffc2b`. AR-001 Low (wording) resolved as option (a) by SR-003 `167906a658`, already on this branch before plan `73d0d6ae98`. No behavioral supplement, rework trigger, CRR, API-REV or DR (N/A).
- Implementation `f98d4dc4cd`: a named 60 s Vitest bound and reason for **only** the repository scan. **Small / Low confirmed** per design Task Size And Architectural Risk. No production, global setting, checker, fixture, package or release input changes. Self-review done; no new design impact. **Code Review** required under the user's standing DEC-005, no direct bypass.

### Behavior trace and design health

| Use case | Requirement / proof | Path and outcome |
| --- | --- | --- |
| UC-001 | REQ-001,002 / AC-001–004 | `S/tests/architecture/others/tracked-imports.test.ts:18–21,29–33` documents `REPOSITORY_SCAN_TIMEOUT_MS = 60_000` and supplies it to the first `it`. The same synchronous whole-checkout command runs once, and must print success and exit 0. No sleep, retry, skip, changed assertion or command argument. |
| UC-002 | REQ-002 / AC-001,003 | The second `it` still creates a scratch git repo, verifies the ignored import fails with the named edge, tracks it and checks success. All setup, cleanup and assertions unchanged, still at the default timeout. |

- **Design health:** the default small-test timeout was below the observed runtime of correct work (up to 10,985 ms; [E2](investigation-notes.md)). Test-harness fix; no production refactor needed. Local constant following E7 rather than a global change or checker rewrite. The check is not a speed assertion. **Limit:** Vitest reports late completion after `spawnSync` returns. It cannot interrupt a permanently blocked child. No child timeout was requested by the corrected design.
- **Scope and removal:** only this one test file outside ticket records, +5/−1. No unused names, superseded path, compatibility mechanism, extra abstraction or new follow-up. Shared principles and project guardrails met; production size limits N/A. Persisted data **Not Affected** (design Data Contract); no migration, reader or frozen change. Rendered frontend **Not Applicable** (test harness only).

### Checks run

Implementation-scoped, not API/E2E sign-off. All candidate checks on `f98d4dc4cd`, except for the explicit temporary AC-004 mutation. Linux aarch64, Node 22.23.5, pnpm 10.28.2, Vitest 4.1.12. Frozen install, Prisma and shared packages already prepared in this worktree. Empty environment plus tool path, scratch HOME/TMPDIR and cached tools, private loopback. One heavy job at a time; the suite uses its own fork pool and `fileParallelism: false`. Verbose reporter for individual test times, no suite timeout override. No base merge.

| ID | Command / steps | Code / criteria | Result and evidence |
| --- | --- | --- | --- |
| IMP-00 | Compare git paths, exact design block and working tree; remove only that block and restore the first case's closing line in memory, compare with base | AC-001 | Pass: [one test file, 5+/1−](evidence/IMP-00-scope.log), reconstructed bytes identical. |
| IMP-01a/b/c | `pnpm -C S exec vitest run tests/architecture/others/tracked-imports.test.ts --no-watch --maxWorkers=1 --reporter=verbose` ×3 | AC-002 | Pass 2/2 on all three. Repository / control: [2379 / 70 ms](evidence/IMP-01a-alone.excerpt.log), [2316 / 70 ms](evidence/IMP-01b-alone.excerpt.log), [2316 / 67 ms](evidence/IMP-01c-alone.excerpt.log). |
| IMP-02 | Temporarily replace 60_000 with 1; run only the repository case by name; restore bytes from HEAD and check `cmp` and `git diff` | AC-004 | Pass as expected failure: [Vitest exit 1, “Test timed out in 1ms.”](evidence/IMP-02-negative.log) after the scan returned at 2292 ms. Restored before the whole suite. |
| IMP-03 | `pnpm -C S test:unit --reporter=verbose` once, own suite settings | AC-003 | [Full suite](evidence/IMP-03-unit.excerpt.log) **failed overall** (exit 1): 11,119 passed, 15 skipped, 8 failed out of 11,142; 1,278 files. Target **passed**, repository 2268 ms (below 60,000), control 70 ms. |
| IMP-04 | Match file, case name, assertion text and totals against Solution Designer's [base run](evidence/SD-01-measure.log) on `b2d014b1be` | AC-003 comparison | Pass: [same 8 cases, 0 new failures](evidence/IMP-04-compare.log), same counts, all eight assertion messages present. No performance claim: the base scan also passed there in 2367 ms. |
| IMP-05 | `pnpm check:module-cycles --ticket` | committed trees | Pass: [target and merge base b2d014b1be](evidence/IMP-05-cycles.log), unchanged 79/221/255, new pairs 0, review “no finding”. |
| IMP-06,07 | `pnpm -C autobyteus-server-ts typecheck` and `pnpm -C autobyteus-web typecheck` | project gates | Both pass with 0 production errors; test errors at baseline: [server 848 / 275 files](evidence/IMP-06-server.excerpt.log), [web 85 / 35 files](evidence/IMP-07-web.excerpt.log). |
| IMP-08a–c | `pnpm check:test-catalog` and `python3` on `scripts/check_licensing.py` and `scripts/check_repository_artifact_hygiene.py` | project gates | Pass: [3660 test files, 65 groups](evidence/IMP-08a-catalog.log), [licensing consistent](evidence/IMP-08b-license.log), [hygiene passed](evidence/IMP-08c-hygiene.log). |
| IMP-09 | `bash scripts/check_secrets.sh b2d014b1be..HEAD` | branch hygiene | Pass: [5 commits, no secrets](evidence/IMP-09-secrets.log). |

### Handoff and limits

- **Code Review first** (DEC-005). Check exact diff and SR-003's late-return semantics. Reuse unchanged evidence; API/E2E owns independent validation and remaining once-per-ticket guards. No product API or UI behavior to exercise. No rerun of an unchanged whole suite solely to repeat evidence.
- The other failures are already assigned to autobyteus-827: [FU-001](follow-ups.md), seven migration-order cases after `4d4207fb50` (section C), and the missing NAS-80 scenario name (section B). No rule, global timeout or unrelated test edits. No release, publish, version, tag or deployment. No user nodes, real data or provider keys. Do not stage build outputs.
