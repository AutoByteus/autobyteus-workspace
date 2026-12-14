# Implementation handoff — autobyteus-840 part 2 (840-F3: the desktop waits for its X server) • IR-002

(In progress: written before the code change.)

Part 1's handoff (IR-001, released as v1.5.17-beta.3) is this file at `309b61f9e9`.

## Test Impact Plan

Written before any code change (at `c35f87370f`).

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `build-release` | The change and its tests are under `autobyteus-server-ts/docker/` (this group's folder); it changes what the WSL archive build writes and checks | 3: four program commands replaced; only `docker/wsl/tests/` assert them |
| `others` | Runs on every ticket | — |
| `desktop-shell` | It proves start and stop of the app's own AutoByteus in WSL. None of the code its tests run changes, so part 1's run stands (not rerun) | — |

Not picked: `computers` (no server or web code changes; none of its tests read the WSL image). Kind 9, startup order, is the server's, not the order of the desktop programs inside the image.

| Name or owner | Tests found (all `*.test.*`, `*.spec.*`, `test_*.py`) |
| --- | --- |
| `desktop-programs.mjs` | `docker/wsl/tests/desktop.test.mjs` |
| `autobyteus-wsl-start` | `docker/wsl/tests/start.test.mjs`; `wslHost.spec.ts` (asserts the path only; unchanged) |
| `check-archive.sh`, `Dockerfile.wsl`, `desktop-wsl.conf` | none |
| `wait-for-x` | none (new) |

| Test path or case | Group | Decision | AC |
| --- | --- | --- | --- |
| `docker/wsl/tests/desktop.test.mjs`: exactly the four X programs get the wrapper; a missing wrapper, or a wrapped `dbus` or `tigervnc`, is rejected | `build-release` | Needs Update | AC-4, AC-6 |
| `docker/wsl/tests/wait-for-x.test.mjs`: socket present, late, never; arguments unchanged | `build-release` | Add | AC-4, AC-5 |
| `docker/wsl/tests/start.test.mjs`: `--start` removes the stale X99 socket and lock before supervisord | `build-release` | Add (other cases Still Valid) | AC-4 |
| `wslHost.spec.ts` | `desktop-shell` | Still Valid | — |
