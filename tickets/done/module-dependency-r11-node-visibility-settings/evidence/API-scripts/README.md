# API/E2E scripts (Round 11, autobyteus-106)

The scripts behind the `evidence/API-*.log` files. They ran in a disposable sandbox `/tmp/api106r11` (removed at the end), not in the worktree.

- `bin/prepare gate`: disposable HOME with offline tool caches (pnpm, Prisma engines, electron caches).
- `bin/clone gate <worktree> <sha>`: a fresh clone of the commit under test (no build output), owned by uid 65534.
- `bin/fresh`: runs a command as uid 65534 in a private loopback-only network namespace with an empty environment; the namespace keeps all capabilities (`--keep-caps`), so file permission checks are bypassed (see API-05c).
- `bin/fresh2`: the same isolation with the capabilities dropped after `lo` is up; used from API-05d on.
- `bin/run NAME cmd...`: runs `cmd` through `bin/fresh` (or `bin/fresh2` with `FRESH=fresh2`) in the clone and writes `evidence/NAME.log` (header line, command, output, exit).
- `probes/*.sh|mjs|cjs|py`: the cases (inventory, cheap gates with cycles first, base parity, mutants, type drift, emitted-output comparison, journey and its controls, layer runners, cause checks, trial merge).

The journey creates its own random launch credential at run time; nothing secret is stored here.
