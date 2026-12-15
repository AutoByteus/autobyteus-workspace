# Delivery coverage investigation · autobyteus-98 Round 13 (autobyteus-108) · agent-runtime-node-installs-tests

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the base `e6a31694c9`: `TESTING.md` is the same blob `298591eb8d7f` as in the last four rounds). Written 2026-12-15 02:04 UTC, before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/agent-runtime-node-installs-tests` |
| Ticket head | `2afa0a9935780e11e056be31be8841ba7833c076`: API/E2E's Pass (documents only) on the validated product commit `a59fca83958b2e001a290ffc61d51dbad4cdd49d` (the code review's commit), whose product tree equals the implementer's only product commit `a73084b7e9e96bdc39e9548d8ca6fad4bff1b06f` (`git diff --name-only a73084b7e9 HEAD -- . ':!tickets'` and the same against `a59fca8395` are both empty, checked on the ticket head) |
| Bootstrap base (merge-base) | `e6a31694c938ad2eb11b6416fc85313342c0f71c` |
| `origin/personal`, fetched at the start of this delivery (02:04 UTC) | `e6a31694c938ad2eb11b6416fc85313342c0f71c`: **unchanged** since bootstrap, and the same one API/E2E validated against |
| Integration | **None needed**: the ticket branch already contains the latest base, so there is no merge, no incoming set and no rerun by impact. The tracked tree is clean (the untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` folders are the implementer's typecheck build output, not mine and not staged) |

## Sets

- **Own** (`git diff --no-renames --name-only <merge-base> <ticket head>`): 117 paths. 1 is product: `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` (+4 −1: the harness gets an empty test-owned folder `system-bin` and its start PATH becomes `[imageBin, systemBin]` instead of `[imageBin, "/usr/bin", "/bin"]`, so the 14 cases of `agent-runtime-node-installs.test.ts` stop finding the agent runtimes (`claude`, `codex`, `grok`) that the AutoByteus image installs in `/usr/bin`). 0 paths under `src`. 116 are this ticket's folder.
- **Incoming:** none (`origin/personal` has not moved).
- **Both:** none.

## Reads that decide the groups

- No merge, so the integrated tree is exactly the tree API/E2E validated, plus API/E2E's documents.
- Guides: `RELEASE.md`, `TESTING.md`, `DESIGN.md`, `GLOSSARY.md` and `TEST-CATALOG.md` are read at the blobs on the base (`5c1795228add`, `298591eb8d7f`, `d142f0abb7b7`, `875afa5f2c7a`, `511d94380e05`): the same as in Round 12.
- The fixtures file has two importers (`git grep`): `agent-runtime-node-installs.test.ts` and `node-installs-files.test.ts`; `agent-runtime-node-policy.test.ts` does not import it and is not changed (API/E2E's FU-002 is about it).
- Release path: this ticket changes one test helper of `autobyteus-server-ts`, not one of the four SDK packages. The SDK workflow's path filter (the four SDK package folders, `scripts/application-sdk/**`, `scripts/tests/test_application_sdk_release_workflow.py`, its own workflow file, `pnpm-lock.yaml`) matches 0 of the ticket's 117 paths, so RELEASE.md's "Application SDK packages (npm) > Dry run" does **not** apply, no branch push is needed and the push to `personal` starts no SDK run. `autobyteus-server-ts` stays at 0.1.1; no manifest, lockfile or workflow file is in the diff.
- The ticket adds no test file and no test name; no list that both sides extend is involved, but `pnpm check:test-catalog` is a cheap gate and runs.
- Known trap from the devkit rounds (`.tmp-tests/`) does not apply here; the module-cycle check still runs first. The ticket changes no `src` import and no import at all, so I expect the cycle counts to equal the base's (server `src` 83/672/76, 306/1943/113, 397/2484/133; totals 90 / 225 / 259; no pair gone, none new).

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates | Run on the ticket head now (it is the integrated state), and again on the final merge commit: strict `pnpm check:module-cycles` first (the counts above, 0 new); `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (the product diff against the base is the one helper path). |
| 1, typechecks | **Not rerun.** TESTING.md asks for both for a TypeScript change; both passed on this exact product tree (API/E2E: server 0 production errors, 848 test-file errors in 275 files; web 0 and 85 in 35 files; both equal to their baselines) and nothing came in since. |
| 2 to 6 | Both sets; ticket tests on an incoming file; incoming tests on a ticket file; environment; lists | None: no incoming change. |

Everything API/E2E ran stands on `a59fca8395`: the three files of the folder at the base and at the head in this image (`14 failed | 37 passed (51)` against `51 passed (51)`), the harness-PATH mutants, the three recordings (start PATH, child processes, a private mount namespace without the runtimes), the real-lookup mutants, the runtime-management layer, the whole `pnpm test:unit` against the base in the same sandbox, the module-cycle and typecheck runs, the others group, and the Secret Gate. The architecture review and code review passes stand.

Not run by anyone: the gated container E2E `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (`RUN_NODE_INSTALLS_CONTAINER_E2E=1`; it needs Docker, a buildx-built server package, the image `autobyteus/autobyteus-server:beta` and the network; the sandbox has none; without the gate its 6 cases report skipped; it does not import the fixtures file), the web probe of the `others` group, a second non-image machine, any OS, CPU or Node version but Linux aarch64 and Node v22.23.5.

## Built outputs

The strict module-cycle check reads committed trees only. No built output is used by the planned cases; the two generated `dist/` folders in the worktree (backend SDK and SDK contracts) are untracked build output and are not staged.

## Refresh before the push

The base moves often. Delivery fetches again after the records are written, before the merge, and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
