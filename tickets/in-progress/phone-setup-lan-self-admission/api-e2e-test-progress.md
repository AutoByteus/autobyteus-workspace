# API/E2E Test Progress

Your own progress log while tests run.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-05 08:19Z | GUARD-1 | Completed | Pass | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` all passed |
| 2026-12-05 08:22Z | RE-1..RE-5 | Completed | Pass | Reused from implementation checks IMP-01..IMP-05; confirmed unchanged by commit-impact (`git diff --name-only 4fd17ba4e0 a66694222c` touches no exercised file) |
| 2026-12-05 08:24Z | E2E-1 | Started | — | `env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" pnpm test:e2e`, running in background; machine load very high (fseventsd/windowserver-dominated, per TESTING.md's own note on this machine), no other heavy test/build process detected |
| 2026-12-05 08:47Z | E2E-1 | Completed | Fail (cause found) | 329 files: 326 passed, 3 failed (`agent-runtimes-running-agents`, `application-import-codex-launch`, `application-reload-repair`), 189 skipped; 637/1546 tests passed, 909 skipped. All 3 failures: `Brief Studio importable package missing ... build it with: pnpm -C autobyteus-server-ts test:integration:prepare` — a setup gap on my side (prepare step not run before the suite), named explicitly by the suite itself; none of the 3 touch node-access/admission. Rule 9: cause found, fixed locally, rerun the 3 files only, not the whole suite |
| 2026-12-05 08:48Z | E2E-1-rerun | Started | — | `env -i PATH="$PATH" HOME=<temp2> TMPDIR="$TMPDIR" pnpm --filter autobyteus-server-ts exec vitest run <3 files> --no-watch`, after `pnpm -C autobyteus-server-ts test:integration:prepare` |
| 2026-12-05 08:49Z | E2E-1-rerun | Completed | Pass | 3 files, 12/12 tests passed in 49.92s — confirms the cause was the missing build prerequisite, not a regression; E2E-1 is now green overall (329 files: 329 effectively passing across the two runs, 0 real failures, 189 skipped) |
| 2026-12-05 08:50Z | J-1 | Started | — | `pnpm --silent isolated-app start --build` (builds `autobyteus-web` Electron output for this worktree, then launches an isolated instance); heavy run, started after E2E-1 completed (one heavy run at a time) |
| 2026-12-05 08:55Z | J-1 | Checkpoint | — | Build + launch succeeded: instance `iso-61171-27ae`, fresh data root, no `allowed-local-networks.json` present (confirmed). Running the ticket-owned CDP probe against it |
| 2026-12-05 08:56Z | J-1 | Completed | Pass | Rendered "This computer is on a Wi-Fi or LAN network." and enabled "Allow and show QR code" on the "Same Wi-Fi or LAN" tab, with the network still not allowed throughout. Instance stopped and its data root removed cleanly |
