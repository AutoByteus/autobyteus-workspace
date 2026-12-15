# Delivery coverage investigation · autobyteus-98 Round 12 (autobyteus-107) · private-network-nas08-container-tests

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the base `81bc988980`: `TESTING.md` is the same blob `298591eb8d7f` as in the last two rounds). Written 2026-12-15 00:15 UTC, before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/private-network-nas08-container-tests` |
| Ticket head | `cf74fac6b89c957fc056acb179bec3ed8df61e21`: API/E2E's Pass (documents only) on the validated product commit `070d4f121e367cdfc4735fc2bb9739aaf8015bb3` (the code review's commit), whose product tree equals the implementer's only product commit `0529a7fe9868274b9d28ef7548c3e9d20e9b4959` (`git diff --name-only 0529a7fe98 HEAD -- . ':!tickets'` and the same against `070d4f121e` are both empty, checked on the ticket head) |
| Bootstrap base (merge-base) | `81bc988980ce46447d3f459b7851a5b041da470b` |
| `origin/personal`, fetched at the start of this delivery (00:15 UTC) | `81bc988980ce46447d3f459b7851a5b041da470b`: **unchanged** since bootstrap, and the same one API/E2E validated against |
| Integration | **None needed**: the ticket branch already contains the latest base, so there is no merge, no incoming set and no rerun by impact. The tracked tree is clean (the untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` folders are the implementer's typecheck build output, not mine and not staged) |

## Sets

- **Own** (`git diff --no-renames --name-only <merge-base> <ticket head>`): 118 paths. 1 is product: `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` (+5 lines: a comment and `vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }))`, so the file's two NAS-08 cases stop reading the machine's `/.dockerenv`). 0 paths under `src`. 117 are this ticket's folder.
- **Incoming:** none (`origin/personal` has not moved).
- **Both:** none.

## Reads that decide the groups

- No merge, so the integrated tree is exactly the tree API/E2E validated, plus API/E2E's documents.
- Guides: `RELEASE.md`, `TESTING.md`, `DESIGN.md`, `GLOSSARY.md` and `TEST-CATALOG.md` are read at the blobs on the base (`5c1795228add`, `298591eb8d7f`, `d142f0abb7b7`, `875afa5f2c7a`, `511d94380e05`); none changed since Round 11 except as that round recorded.
- Release path: this ticket changes one test file of `autobyteus-server-ts`, not one of the four SDK packages. The SDK workflow's path filter (the four SDK package folders, `scripts/application-sdk/**`, `scripts/tests/test_application_sdk_release_workflow.py`, its own workflow file, `pnpm-lock.yaml`) matches 0 of the ticket's 118 paths, so RELEASE.md's "Application SDK packages (npm) > Dry run" does **not** apply, no branch push is needed and the push to `personal` starts no SDK run. `autobyteus-server-ts` stays at 0.1.1; no manifest, lockfile or workflow file is in the diff.
- The ticket adds no test file and no test name (the six existing cases of the changed file stay); no list that both sides extend is involved, but `pnpm check:test-catalog` is a cheap gate and runs.
- Known trap from the devkit rounds (`.tmp-tests/`) does not apply here; the module-cycle check still runs first. The ticket adds a `vi.mock` of an existing `src` module and changes no `src` import, so I expect the cycle counts to equal the base's (server `src` 83/672/76, 306/1943/113, 397/2484/133; totals 90 / 225 / 259; no pair gone, none new).

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates | Run on the ticket head now (it is the integrated state), and again on the final merge commit: strict `pnpm check:module-cycles` first (the counts above, 0 new); `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (the product diff against the base is the one test path). |
| 1, typechecks | **Not rerun.** TESTING.md asks for both for a TypeScript change; both passed on this exact product tree (API-05a server: 0 production errors, 848 test-file errors in 275 files; API-05b web: 0 and 85 in 35 files; both equal to their baselines) and nothing came in since. |
| 2 to 6 | Both sets; ticket tests on an incoming file; incoming tests on a ticket file; environment; lists | None: no incoming change. |

Everything API/E2E ran stands on `070d4f121e`: API-03 (inventory and scope), API-04 and API-15a (module graph, the ticket scope and the strict run), API-05 (typechecks), API-06 (the file at the base and at the head in this container: `2 failed | 4 passed` against `6 passed`), API-07 (mutants: the stand-in removed, answering `true`, throwing, mistyped path, and the role's container state), API-08 (marker really absent, two methods), API-09 (role test, `tests/unit/private-network`, the remote-collaboration server-unit layer), API-10 (no leak into other files), API-11 (the whole `pnpm test:unit` against the base in the same sandbox), API-12 (built server and the two-server E2E), API-13 (mDNS not runnable here), API-14 (others), API-15 and the Secret Gate. The architecture review and code review passes stand.

Not run by anyone: the gated mDNS test (`RUN_LOCAL_NETWORK_MDNS=1`; the sandbox has only loopback and no multicast, and that test imports neither the changed file nor the composition), `peer-background-task-status` and `peer-host-refused`, the web probe `native-video-node.mjs` (ffmpeg and a phone), a second non-container machine, any OS, CPU or Node version but Linux aarch64 and Node v22.23.5 (the file's `describe` is skipped on win32).

## Built outputs

The strict module-cycle check reads committed trees only. No built output is used by the planned cases; the two generated `dist/` folders in the worktree (backend SDK and SDK contracts) are untracked build output and are not staged.

## Refresh before the push

The base moves often. Delivery fetches again after the records are written, before the merge, and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
