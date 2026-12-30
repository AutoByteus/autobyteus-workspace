# Implementation handoff — autobyteus-1018, web typecheck memory

## Upstream Artifact Package

Ticket-relative: [requirements](requirements-doc.md) approved for SR-001, [investigation](investigation-notes.md), [solution record](solution-revision-record.md), [design](design-spec.md), [measurements](evidence/SD-01-heap-and-inputs.txt), [direct handoff](handoff-architecture-design-complete.md). No UI supplements. Architecture review report / record N/A (Small + Low); no rework trigger.

## Current Implementation Summary

Initial baseline [IR-001](implementation-revision-record.md) for SR-001, commit `ad1c48d7bb` on `codex/autobyteus-1018-web-typecheck-memory` (target `personal`). ARCH-REV, CRR, API-REV, DR, triggering findings: N/A. No release.

### Routing Classification

- `task_size=Small`, `architectural_risk=Low` confirmed against design § Task Size And Architectural Risk. Four files; no module, API, persisted data, security or lifecycle change. Direct API/E2E after lightweight self-review. No observed design escalation. Runner memory and standalone equivalence still need downstream validation.
- Scope Guardrail respected. No change to either baseline, compiler selection, type projects, explicit exclusion lists, server limits, docs of project-wide rules or local parent workspace.

### Reviewed Behavior Implementation Trace / Key Files

| UC | Path | Expected effect / evidence |
| --- | --- | --- |
| UC-001 | Web typecheck → prepare:shared-types → Nuxt prepare reads `autobyteus-web/nuxt.config.ts` baseConfig → generated project → web script → runner | Workspace is the package parent, not the outer pnpm workspace. Compare IMP-01 with IMP-04/06. |
| UC-002 | `autobyteus-web/scripts/typecheck.mjs` → per-project Node process | 6144 MB for Nuxt only. Cross-package remains 4096 MB. IMP-05 checks 75% locally; AC-003/005 open. |
| UC-003 | `scripts/typecheck-gate/run-typecheck-gate.mjs`: runProject → runTypecheckGate | Parse diagnostics from both streams before returning on signal. Keep signal/fatal cause; no crash trace noise. With any compiler failures, print observed errors and incomplete totals, suppress lower counts, return 1 before writes. IMP-02/03 cover a new error followed by a signal and update refusal. |
| UC-004 | Same runner, no compiler failures | Lower counts still reported and require shrinking. IMP-03. |
| UC-005 | Nuxt dev, tests and build all read baseConfig | Same explicit workspace as standalone discovery (SD-01). Web tests IMP-03. Desktop runners still required. |

### Self-review, design health and risks

- Confirmed local implementation defect; no refactor needed. The runner previously returned empty diagnostics on signal. Reusing the existing parser before the signal return is required by the design's positive diagnostic case. Incompleteness follows compiler failures, not ordinary production diagnostics or baseline differences. One signal suffices in real use; no synthetic OOM load or special-case exception.
- No obsolete behavior retained, compatibility layer, dead code found in touched files, unrelated finding, extra data shape or design deviation. Reapplied shared design principles and DESIGN.md rules 1, 5, 11, 12. Source nonblank lines after: Nuxt config 268, web runner config 50, shared runner 138; largest source delta 21 lines. Persisted data: Not Affected per design; no transition. Frontend rendered-result check: Not Applicable — compiler configuration and CLI output only.
- Assumes web remains one directory below the repository. The cap is not a memory target. Future project growth could hit runner RAM before V8's cap; escalate a release runner memory failure or standalone build change to Solution Designer.

## Test Impact Plan

Before source edits (SR-001; base 6d2bf0d5a1; design commit c2b5f4147c). TESTING.md and TEST-CATALOG.md, inventory via `pnpm test-catalog:files build-release others`.

| Pick | Reason | Cross-cutting |
| --- | --- | --- |
| build-release (86) | Nuxt workspace, compiler limit, shared runner called by web + server; desktop build runs web gate | #3 (limit and failure output); no other test asserts the old limit or crash output |
| others (59) | Whole-tree checks | Always |

Search: `rg` for `NUXT_APP_HEAP_MB|runTypecheckGate|run-typecheck-gate|nuxt\.config|scripts/typecheck\.mjs|fewer errors than the baseline|workspaceDir\s*:` and `4096|typecheck|--max-old-space-size` over catalog test patterns including probes and gated tests (excluding tickets). No removed/renamed symbol. No new test fixture or runtime input. Decisions:

| Test / case | Group | Decision | Scope / why |
| --- | --- | --- | --- |
| autobyteus-web/scripts/__tests__/build-release/typecheckGate.spec.ts, signal with new diagnostic and non-empty baseline | build-release | Add | AC-006: cause, incomplete counts, positive diagnostic, no lower counts, no write. Prove red before runner change. |
| Same spec, complete lower counts | build-release | Needs Update | AC-007: assert the file line before the existing shrink. |
| Same spec, remaining cases | build-release | Still Valid | Keep parser, classification, baseline & fail-closed tests. Run whole spec. |
| Other 85 files from inventory | build-release | Still Valid | No changes to packaging policy, platform scripts, installers, SDKs, release workflows or launchers. No direct gate coverage. Run the real gates for AC-001/002/004; clean standalone and desktop runners AC-003/005. |
| All 59 including demoImportBoundary, source-index | others | Still Valid | Demo entry and source classification unchanged. Run project gates, guards and focused web units here. Broader always-run coverage belongs to API/E2E. |
| composerFontSize, novnc-package-contract, node-vocabulary-probe | composer, computers, nodes | Still Valid | Nuxt references check viewport, noVNC packaging or describe proxy, not workspace resolution. |
| Remaining hits across groups including agent/tool-approval-flow, devkit type checks, context limits, model-routing and server live-test comment | Not shared gate | Still Valid | Different workspace field, unrelated numeric constants, CLI or comments, not these policies. |

All unpicked groups: application/runtime features and their test inputs are unchanged. No UI, contract, provider or generated GraphQL change. No assertion repeating a config constant: inspect the real generated exclude instead. Selected: pre-fix web gate, regression before/after, nested fresh install + web, compiler at 4608 MB, server build + web, server typecheck, guards, cheap gates and branch build-only dispatch. No publishing.

### Group Evaluation

| Group | Before → after | Answer | Why |
| --- | --- | --- | --- |
| build-release | 86 → 86 (`pnpm test-catalog:files build-release others`) | Still one feature | The gate is a desktop build prerequisite. Group covers checks, scripts, packaging, launch/install and verification of build products. Only added assertions/case to existing gate spec, no new file or new test boundary. |

## Checks Run

macOS arm64, Node 22.23.1, pnpm 10.28.2, 2026-12-30. Evidence paths relative to `evidence/`. Commands from repository root except as specified. The design prototype was removed, so these checks use the committed implementation.

| ID | Command / commit | Boundary and AC | Result | Evidence / look for |
| --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-web typecheck`, c2b5f4147c before edits | Actual nested failure; AC-001,006 | Fail as expected | IMP-01-before.txt — SIGABRT, heap out of memory and 27 “fewer errors” lines |
| IMP-02 | `pnpm -C autobyteus-web test:nuxt scripts/__tests__/build-release/typecheckGate.spec.ts --run --maxWorkers=2`, c2b5f4147c + spec only | AC-006 regression on old runner | Fail as expected | IMP-02-03-spec.txt — tests/new.ts missing, tests/unread.ts reported lower |
| IMP-03 | Same command adding `scripts/__tests__/others tests/integration/others` and `--reporter=verbose`, ad1c48d7bb | AC-006/007; runner + six web others files | Pass | IMP-02-03-spec.txt — 48 passed (30 gate tests); signal and complete decline |
| IMP-04 | Fresh nested clone of ad1c48d7bb → `pnpm install --frozen-lockfile` only → `pnpm -C autobyteus-web typecheck`; resolve generated .nuxt/tsconfig.json excludes | AC-001; shared preparation, Nuxt, all four projects | Pass | IMP-04-fresh.txt — ../../node_modules, 0 production, 84 in 34 (58 + 26 + 0 + 0), PASS |
| IMP-05 | Same checkout ad1c48d7bb before server build: `cd autobyteus-web && /usr/bin/time -l node --max-old-space-size=4608 node_modules/vue-tsc/bin/vue-tsc.js -p tsconfig.json --noEmit --pretty false` | AC-004; Nuxt at 75% | Pass | IMP-05-headroom.txt — compiler exit 2 for 58 expected errors in 27 files, matched by file, zero signals; RSS 4,536,811,520 bytes |
| IMP-06 | ad1c48d7bb: same nested clone, `nice -n 10 pnpm -C autobyteus-server-ts build`, then `nice -n 10 pnpm -C autobyteus-web typecheck` | AC-002; used checkout | Pass | IMP-06-after-build.txt — dist/app.js present; same four counts and PASS; web baseline unchanged |
| IMP-07 | ad1c48d7bb: `nice -n 10 pnpm -C autobyteus-server-ts typecheck` | Other caller of shared runner | Pass | IMP-07-server.txt — 0 production; 712 in 242 (baseline 712 in 242), PASS |
| IMP-08 | ad1c48d7bb: `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog`, `pnpm check:module-cycles --ticket`, `pnpm -C autobyteus-web` with `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `scripts/check_secrets.sh origin/personal..HEAD` | Project gates | Pass | IMP-08-gates.txt — 3,783 tests in 80 groups; ticket cycle mode, target origin/personal 952947ea34, base 6d2bf0d5a1; no new pair, review: no finding. All exits 0. |
| IMP-09 | ad1c48d7bb: direct runTypecheckGate with a partial compiler and then missing compiler, update enabled (steps in evidence) | AC-006 / UC-003: actual positive production + higher count from both streams and fatal cause; failure alone prevents shrink | Pass | IMP-09-failure.txt — two “Gate return: 1. Baseline unchanged.”, both totals incomplete, no “fewer” |

- Base merged this round: **No**. At ticket cycle check, origin/personal had advanced with server changes including server baseline. No overlap with four edits then. Recheck incoming changes at integration and apply TESTING.md rerun-by-impact including both typechecks and strict cycles.
- Environment notes: fresh install warned about not-yet-built application devkit bin and ignored @google/genai script. Nuxt duplicate store imports and Vitest KaTeX warnings observed; none stopped the checks. No change to prepare scripts. Both SDK dist folders in the assigned worktree are untracked generated output; keep uncommitted.

## Downstream Coverage / Still Required

- API/E2E: independently pick groups; reuse unchanged evidence and cover remaining always-run checks. AC-003: separate standalone fresh clone outside a parent pnpm workspace, frozen install only, web gate; follow TESTING.md fresh-start desktop checks. No broader suites, app launch, packaging or standalone proof claimed here.
- **AC-005 must pass before merge**, start early: pushed ticket branch, build only on all five desktop targets per RELEASE.md (`pnpm release:test --ref codex/autobyteus-1018-web-typecheck-memory`); verify run commit and results. Not run: GitHub integration access check reported no access in this run (AUTOBYTEUS_GITHUB_API_URL not set). User notified of required integration. No push or dispatch attempted; use a run with authorized access, scan secrets before first push. Do not waive this check or infer runner headroom from local RSS. No release.
