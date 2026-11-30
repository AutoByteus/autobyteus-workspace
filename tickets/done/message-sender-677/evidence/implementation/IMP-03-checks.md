# IMP-03 — Full suites and checks (commit `67f9349d08`)

All runs used `env -i PATH HOME TMPDIR USER` on darwin-arm64, 2026-11-30. Files are in `IMP-03/`.

| Check | Result | File |
| --- | --- | --- |
| Server unit (`test:unit`) | 1121 files passed, 5 skipped; 9322 tests passed, 9 skipped. One run-time failure: `tracked-imports` timed out at 5 s under load, then passed alone (2/2). An earlier run's 3 failures were the pinned lists of later migrations, fixed in `67f9349d08` | `server-unit-summary.txt` |
| Server integration (`test:integration`, after `test:integration:prepare`) | 93 files passed, 21 skipped; 532 tests passed, 71 skipped | `server-integration-summary.txt` |
| `autobyteus-ts` unit (`vitest run tests/unit`) and `tsc -p tsconfig.build.json --noEmit` | 319 files, 2207 tests; tsc exit 0 | `autobyteus-ts-unit-summary.txt` |
| Web `test:nuxt` | 825 of 826 files. One failure: `client-data-migrations/__tests__/electron-file-runner.spec.ts` (a console spy). It is not touched by 677 and passed 10/10 alone | `web-nuxt-summary.txt` |
| Web `test:electron` | 64 of 65 files. One failure: `PortOwnerInspectorFaults` (the 1000 ms subprocess deadline, the same timing case as in 674). It passed 11/11 alone | `web-electron-summary.txt` |
| Server and web typechecks | Production errors 0; test errors at baseline (972 and 85) | `server-typecheck.txt`, `web-typecheck.txt` |
| `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `codegen:check` | Pass; `generated/graphql.ts is current.` | as named |
| `check:contract-dist` | `PASS: the tracked dist/ of 3 contract packages matches their source.` | `check-contract-dist.txt` |
| Phone demo build | `The demo answers all 267 compiled operations (handled or listed as unreachable).` | `demo-build.txt` |
