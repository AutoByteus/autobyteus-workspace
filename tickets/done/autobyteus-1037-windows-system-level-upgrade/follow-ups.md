# Follow-Ups

| ID | What Is Wrong, And Where | Evidence | Why Outside This Ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- |
| FU-001 | A Windows installation keeps the Linux of its first setup for ever. When the server really needs a newer base (a new browser or desktop, a system package, security updates of the base), Windows can't get it, and the level check refuses such a release | Rehearsed on the user's PC, 2026-12-30, below | No release needs it today; the current server runs on every installed Linux | "Windows app: replace its Linux with the current release's and keep the user's data", to be done before the needed level is raised above 3 | No | |
| FU-002 | `autobyteus-server-ts/tests/support/docker-node-system-level.ts` mounts a changed level file so that a test package is accepted. It overrides the very refusal that a real user meets, and is part of why autobyteus-884 missed this fault. Five test files and TESTING.md use it | [design-review-report.md](design-review-report.md), Residual Risks | It does no harm after this change: every image from level 3 on accepts the package without it | "Remove the test helper that overrides a node's system level, and its place in TESTING.md" | No | |
| FU-003 | The Server Docker workflow already exceeds the source size guardrail | Implementation Engineer, IR-001: `.github/workflows/release-server-docker.yml`, 572 non-empty lines on b6591759dd, 571 after | The package check has its own script; moving other jobs is outside its scope | "Consider extracting the server image index and publication shell steps when changing those jobs" | No | |
| FU-004 | API/E2E: in the published 1.5.19-beta.2 starter, Node 22.23.5 asserted in undici Parser.finish on EOF while paused, with a fast Python HTTP/1.0 loopback feed. The test update was interrupted before the switch | API-06, evidence/API-06.txt; same signed bytes reached self-check over a paced HTTP/1.1 fixture | Test-source condition before unpack; no reproduction on the GitHub release source. Node runtime and installed starter unchanged | Check whether abrupt server close affects ordinary node downloads, and if needed improve starter recovery in future images | No | |

## FU-001: What The Rehearsal Showed

With published archives (1.5.19-beta.2 and 1.5.22-beta.9), WSL 3.0.5.0:

- Import the new Linux beside the old one: about 47 s (download 2.8 GB, about 5 min there).
- `/mnt/wsl` is shared between Linuxes: a bind mount of the old root there is visible in the new one, without administrator rights. It is writable there even when the old side made it read-only; the new side must remount it read-only itself.
- `cp -a` of a 3.3 GB home with 101,000 entries: about 30 s; owners, modes, times, links, hard links and sparse files are equal.
- **Swapping the disk files does not work:** a stopped Linux's `ext4.vhdx` stays locked while any other Linux runs, and `wsl --manage --move` fails with a sharing violation.
- **Switching the names works, both ways:** set `DistributionName` under `HKCU\Software\Microsoft\Windows\CurrentVersion\Lxss`. The start, `\\wsl.localhost\<name>` and `--unregister` follow at once. Then the folder differs from `X:\AutoByteus\Linux`, which `wslHost.ts` and the uninstaller expect.
- The space needed is the new Linux plus the user's home folder.
