# IMP-002 — Checks

- Date: 2026-11-29, at `4d18558ce1` (code) and `bb2c369118` (docs).
- Every run used `env -i PATH HOME TMPDIR USER`, one heavy run at a time. Other agents keep the machine loaded, so load
  averages are given where they matter.

| Check | Result |
| --- | --- |
| `pnpm -C autobyteus-server-ts typecheck` | PASS: production 0 errors; tests 972 in 299 files (baseline) |
| `pnpm -C autobyteus-server-ts test:unit` | `Test Files 1117 passed \| 5 skipped (1122)`, `Tests 9315 passed \| 9 skipped (9324)` |
| `pnpm -C autobyteus-server-ts test:integration:prepare`, then `test:integration` (whole suite) | `Test Files 93 passed \| 21 skipped (114)`, `Tests 539 passed \| 71 skipped (610)` |
| Built-server E2E `context-file-size-limits-built-server.e2e.test.ts`, default run plus both gates | `Tests 11 passed (11)` (IMP-003) |
| `pnpm -C autobyteus-web typecheck` | PASS: production 0 errors; tests 85 in 35 files (baseline) |
| `pnpm -C autobyteus-web test:nuxt --run` | `Test Files 821 passed (821)`, `Tests 6405 passed \| 2 skipped (6407)`, exit 0 |
| `pnpm -C autobyteus-web test:electron --run` | `Tests 1 failed \| 542 passed (543)`: `PortOwnerInspectorFaults` (FU-001) at a 1-minute load of 142; alone it passes 11 of 11 |
| `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Passed |
| `pnpm check:contract-dist` | PASS |
| `scripts/__tests__/mobileBuildChecks.spec.ts` (demo coverage) | passes (no operation added) |

The first full nuxt run exited 1 although every test passed. My new "no limit set" composer case had left its upload mock
returning nothing, so the component threw while rendering. Fixed: the mock now resolves a real draft attachment. The rerun
exits 0.
