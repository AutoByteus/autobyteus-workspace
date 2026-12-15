# API/E2E scripts of Round 13 (autobyteus-108, `agent-runtime-node-installs-tests`)

Scripts I wrote or adapted to validate the node-installs harness start PATH change. They ran in a throwaway sandbox `/tmp/api108r13` (removed after the round); this folder keeps them so the checks can be repeated.

- `bin/clone`: clone the committed candidate (no hardlinks, no build output) as the unprivileged user.
- `bin/prepare`: offline caches (pnpm store, corepack) for the disposable HOME.
- `bin/fresh`: run a command as uid 65534 in a private loopback-only network namespace with an empty environment (allowlist) and a disposable HOME; the namespace's capabilities are kept (used only for the mount-namespace case API-09).
- `bin/fresh2`: the same with the capabilities dropped (used for every other case, as a normal user).
- `bin/run NAME cmd...`: run in the clone and write `evidence/NAME.log` (header with commit, time, platform; the command; the output; the exit code).
- `bin/progress`: appends one row to `api-e2e-test-progress.md`.
- `probes/state.sh` API-01 · `probes/inventory.sh` API-03 · `probes/cheap.sh` API-04 · `probes/base-vs-head.sh` + `probes/compare-saved.sh` API-06 · `probes/mutations.sh` + `probes/mutate.py` API-07 · `probes/record-startpath.sh` + `probes/classify.py` API-08a · `probes/record-spawn.sh` + `probes/spawn-rec.cjs` + `probes/spawn-classify.py` API-08b · `probes/view-usr-bin.sh` + `probes/in-view.sh` API-09 · `probes/group.sh` API-10 · `probes/suite.sh` + `probes/suite-excerpt.sh` API-11a · `probes/base-files.sh` API-11b · `probes/flaky.sh` API-11c · `probes/docker-check.sh` API-12 · `probes/others-*.sh`, `probes/layer.sh`, `probes/nih-cause.sh` API-13 · `probes/strict-cycles.sh` API-14a · `probes/final-state.sh` API-14b.
- `probes/pnpm-direct/pnpm`: a shim that runs the cached pnpm 10.28.2 without corepack (the sandbox has no registry).

Safety: nothing here touches the user's node (never port 8000 or 8001, never `/home/autobyteus/server-packages`), real data, credentials or a provider. The machine's `/usr/bin`, `/bin` and `/.dockerenv` are only read: the runtime-less view (API-09) exists only inside a private mount namespace and vanishes with it. Vitest's environment isolation strips non-allowlisted environment variables, so the probes pass their variables under the allowlisted `NODE_` prefix (`NODE_STARTPATH_LOG`, `NODE_SPAWN_LOG`).
