# API/E2E scripts (Round 12, autobyteus-107)

The scripts behind the `evidence/API-*.log` files. They ran in a disposable sandbox `/tmp/api107r12` (removed at the end), not in the worktree. Copied from Round 11's `API-scripts` and adapted (sandbox name, base `81bc988980`).

- `bin/prepare gate`: disposable HOME with offline tool caches (pnpm, Prisma engines, electron caches).
- `bin/clone gate <worktree> <sha>`: a fresh clone of the commit under test (no build output), owned by uid 65534.
- `bin/fresh`: runs a command as uid 65534 in a private loopback-only network namespace with an empty environment; the namespace keeps all its capabilities (`--keep-caps`). Used only for API-08a, which needs `unshare --mount` and a `chroot`.
- `bin/fresh2`: the same isolation with the capabilities dropped after `lo` is up; used for every other case (file permission checks apply as for a normal user).
- `bin/run NAME cmd...`: runs `cmd` through `bin/fresh` (or `bin/fresh2` with `FRESH=fresh2`) in the clone and writes `evidence/NAME.log` (header line, command, output, exit).
- `probes/*`: the cases: `state`, `inventory` (scope oracle, isolation settings, module resolution), `cheap` (cycles first), `base-vs-head` (the file in a container at both commits), `mutations` and `mutations-b` (10 mutants of the stand-in and the source), `hide-marker` + `marker-inner` + `marker` (a private mount namespace without `/.dockerenv`), `marker-preload` + `no-dockerenv.cjs` (the second method), `leak` (the stand-in does not reach other files; `--no-isolate` control), `suite` + `suite-excerpt` (the whole unit suite at HEAD, excerpt by case), `base-files` + `flaky` (the failing files at the base; the ETag flake), `group-layer`/`layer` and `others-*` (catalog layers), `nih-cause`, `multicast-control`, `mdns-relevance`, `strict-cycles`, `final-state`.

Nothing secret is stored here; no provider key, no user node, no real data. The machine's `/.dockerenv` is only read, never renamed or written.
