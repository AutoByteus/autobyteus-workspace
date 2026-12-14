# Delivery coverage investigation · server-typecheck-frontend-sdk

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact"). The base did not move, so the plan is short. Written 2026-12-14 06:27 UTC, after the cheap gates had run: with no base input there was no group to decide on beyond group 1 and the CR-001 re-verification, so no plan was needed to choose between runs. The results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/server-typecheck-frontend-sdk`, HEAD `53968d28bebda27e64d1a35f52284c753af8c6ae` |
| Base `origin/personal`, fetched 06:16 and again 06:25 UTC | `b8485fcf1bd67ed3160addd48419ec5e629d9bc2` |
| Merge-base | `b8485fcf1b`, equal to the base. HEAD is 14 ahead and 0 behind. |
| Merge needed | No. `origin/personal` is an ancestor of HEAD; no checkpoint commit and no merge commit. |
| Validated commit (API/E2E) | `f38743e5da`; its reports came in `56ba103f41`, `0fa07d456b`, `e20da07d85` |
| Change since the validated commit | `53968d28be`: the comment in `autobyteus-server-ts/tsconfig.tests.json` only (CR-001, made by delivery) |

## Sets

- Own set (`git diff --name-only <merge-base> HEAD`): 98 paths. 2 are product: `TESTING.md`, `autobyteus-server-ts/tsconfig.tests.json`. 96 are this ticket's folder.
- Incoming set (old base to new base): 0 paths. The base has not moved since the ticket was bootstrapped.
- Overlap: none.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap whole-tree gates | Run on the final commit: strict `pnpm check:module-cycles` against the fetched base, licensing, artifact hygiene, `pnpm check:test-catalog`, Secret Gate over `origin/personal..HEAD`, `git diff --check` (evidence of other roles excluded), the scope oracle. |
| 2 | Files in both sets | None. |
| 3 | The ticket's tests whose inputs the base changed | None; the base did not change. |
| 4 | Incoming tests that exercise ticket files | None; nothing is incoming. |
| 5 | Environment changes | None. The toolchain is the one API/E2E used (Node 22, pnpm 10.28.2, lockfile unchanged). |
| 6 | Lists | Not applicable. |
| CR-001 | The comment edit is the one input that changed since the validated commit. API/E2E said the comment-only edit means API-02 and API-08 are rerun on the new commit. | Rerun both in delivery: the real gate on `53968d28be` in a clean worktree with no frontend SDK `dist` (the API-02 equivalent), and the scope oracle (the API-08 equivalent). Plus: the parsed config before and after the edit is identical. |

## Not rerun, and why

- API-03 (misuse probe), API-04 (base config control), API-05b (built SDK), API-06 (stale `dist`), API-07 (resolution probe): they depend on the parsed config, which the edit leaves identical (hash `b61646ec70e24cbc` before and after). Their results hold by construction.
- The web typecheck (IMP-07, `13bcadd85f`): the web project does not read `tsconfig.tests.json`; the only reader is `autobyteus-server-ts/scripts/typecheck.mjs:23`. The product diff since IMP-07 is comment-only.
- The `others` group, the build/release subset and the Brief Studio integration run (API-10..12): API/E2E ran them on the validated commit; no file they exercise changed after it.
- Not run by anyone, see the release report: the native-video-node probe, desktop-package, electron-*, isolated-app, linux-install, server-starter, live provider suites, Docker, desktop packaging, `pnpm release:test`.

## Refresh before the push

The base moves fast. Delivery fetches again immediately before the push and again after the records. If it moved, the incoming set is computed old base to new base and this plan gets a refresh section.
