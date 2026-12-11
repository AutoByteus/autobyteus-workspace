# API/E2E Test Progress — autobyteus-779

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) Planned Cases (same case IDs)
- Checkout: `/private/tmp/a779/repo` (fresh clone, branch `api-e2e-779` from `306b6dd4ca`)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-11 07:53 | API-02 | Started | — | fresh clone, `pnpm install --frozen-lockfile`, release macOS ARM64 build + verify steps, background; log `/private/tmp/a779/logs/API-02-fresh-start-build.log` |
| 2026-12-11 08:00 | API-02 | Completed | Pass | `FRESH-START BUILD PASS`, exit 0; packaged marker contract 2 |
| 2026-12-11 08:00 | API-05 J12 | Started | — | real CLI refusals (no build needed) |
| 2026-12-11 08:01 | API-05 J12 | Completed | Pass | USAGE_ERROR ×2 (exit 2), APP_TEST_VAULT_EDIT_UNSUPPORTED (exit 3), no instance |
| 2026-12-11 08:02 | API-04 | Started | — | new `test-vault-editing.e2e.test.ts` under env -i in the clone |
| 2026-12-11 08:05 | API-04 | Checkpoint | — | run 1: TVE-04 failed on my test's GraphQL type name (`CustomProviderInput` → `CustomProviderInputObject`); fixed, rerun |
| 2026-12-11 08:07 | API-04 | Completed | Pass | run 2: 6/6; negative controls NC-1…NC-4 caught (rerun after fixing my detector); test committed in clone |
| 2026-12-11 08:08 | API-03 | Started | — | existing `test-vault-selection.e2e.test.ts`, env -i |
| 2026-12-11 08:03 | API-03 | Completed | Pass | 5/5 |
| 2026-12-11 08:03 | API-05 | Started | — | J1 editable instance start |
| 2026-12-11 08:08 | API-05 | Checkpoint | — | J1–J8 Pass (editable start, UI save new/replace, search key, custom create/delete, MCP refused, terminal env clean, read-only test server beside it); next J9 restart |
| 2026-12-11 08:11 | API-05 | Completed | Pass | J1–J12 Pass; value scan 0 matches in 291 data-root files + logs (positive control matched); no instance left |
| 2026-12-11 08:11 | API-06 | Started | — | DeepSeek/Mistral live test with fake keys on throwaway vault, strict |
| 2026-12-11 08:11 | API-06 | Completed | Pass | strict0: 5 skips with the replace hint, exit 0; strict1: same 5 as failures (by design), exit 1; no value in logs |
| 2026-12-11 08:12 | API-07 | Started | | whole server E2E in clone a924b02400, env -i, fresh HOME; log logs/API-07-server-e2e.log |
| 2026-12-11 08:41 | API-07 | Checkpoint | — | suite done: 148 passed, 5 failed files all "Brief Studio importable package missing" (my clone lacked test:integration:prepare; setup gap); new + selection vault files passed; next API-07b prepare + rerun of the 5 |
| 2026-12-11 08:41 | API-07b | Started | — | test:integration:prepare then the 5 files, --maxWorkers=2 |
| 2026-12-11 08:43 | API-07b | Completed | Pass | prepare exit 0; 5 files 21 tests passed |
| 2026-12-11 08:43 | API-07 | Completed | Pass | 148 + 5 (API-07b) of 153 run files pass, 195 gated-skipped; no failure from this change |
| 2026-12-11 08:43 | API-08 | Started | — | server typecheck |
