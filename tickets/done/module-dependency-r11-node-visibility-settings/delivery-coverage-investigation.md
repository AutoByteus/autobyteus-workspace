# Delivery coverage investigation · autobyteus-98 Round 11 (autobyteus-106) · module-dependency-r11-node-visibility-settings

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the base `f8e276e709`: `TESTING.md` is the same blob `298591eb8d7f` as on the old base). Written 2026-12-14 21:43 UTC, before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/module-dependency-r11-node-visibility-settings` |
| Ticket head before the merge | `f2a903e44151381e12c3c173e44a07a84fd984a7`: API/E2E's Pass (documents only) on the validated product commit `7e539c2497a35d77621f97bcebb1eb90098c54c0` (the code review's commit), whose product tree equals the implementer's `e846f0ec03` (`git diff --name-only e846f0ec03 f2a903e441 -- . ':!tickets'` and the same against `7e539c2497` are both empty) |
| Bootstrap base (merge-base) | `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2` |
| `origin/personal`, fetched at the start of this delivery (21:42 UTC) | `f8e276e709439c885f872b2fcf18a45f722b85bb`: **moved** since bootstrap and since API/E2E validated (API/E2E reported the move and a clean scratch merge with a strict module-cycle pass) |
| Integration | Merge of `origin/personal` into the ticket branch, `git merge --no-ff -F` on the ticket worktree (no rebase): merge commit `2328c984d2264145ce30852b7c7c8978bda1f3d8`, parents `f2a903e441` (ticket head) and `f8e276e709` (base), tree `76ec40573eb5`. Clean, no conflict. Before any gate I checked the two parents, and that the product diff of the merge against `origin/personal` is exactly the ticket's two files. The tracked tree was clean before the merge and `git stash create` exited 0 (the untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are build output, not mine and not staged) |

## Sets

- **Own** (`git diff --no-renames --name-only 5b7bc71aea f2a903e441`): 129 paths. 2 are product, both in `autobyteus-server-ts`: `src/private-network/node-visibility.ts` (the type-only change: `NodeVisibility` states the two settings it uses instead of importing the settings service type) and `tests/unit/private-network/node-info.test.ts` (+4 `NodeVisibility` cases). 127 are this ticket's folder.
- **Incoming** (`git diff --no-renames --name-only 5b7bc71aea f8e276e709`; the same list as `f2a903e441` to the merge commit, md5 `dbe31186d6c7` for both): 179 paths = the merge of ticket `anthropic-thinking-prefix-binding` (autobyteus-102): 133 paths in `tickets/done/anthropic-thinking-prefix-binding/`, and 46 others: `autobyteus-ts/src` 20 files (agent loop `llm-phase*.ts`, `agent-turn-runner.ts`, LLM error classes, prompt renderers, media sanitizer and payload formatter, memory manager, working-context snapshot store, file store), `autobyteus-ts/tests` 18 files, `autobyteus-server-ts/src` 1 file (`memory-sync/shared/memory-sync-path-policy.ts`), `autobyteus-server-ts/tests` 2 files (a built-server pinned-media E2E and a memory-sync scanner unit test), 4 documents (`GLOSSARY.md`: a Memory entry; `autobyteus-ts/docs/agent_memory_design.md`; two `autobyteus-server-ts/docs` memory documents).
- **Both:** none (the comm of own and incoming non-ticket paths is empty). No conflict was resolved.

## Reads that decide the groups

- The ticket's product code is `NodeVisibility` in `private-network/node-visibility.ts`; its test file reads `registerPrivateNetworkRoutes`, `NodeInfoResponder`, `PrivateNetworkListener`, `routeAccessFor` and the node-access test gate. None of these imports a memory-sync file or one of the 20 changed `autobyteus-ts` sources by path (`git grep` of `memory-sync-path-policy` finds only the memory-sync folder and the incoming scanner test). `autobyteus-ts` is a workspace dependency of the server, so the server typecheck reads it through its built output.
- No incoming test mentions `private-network`, `node-visibility` or `NodeVisibility` (`git grep` over the incoming test files is empty).
- Environment: no `pnpm-lock.yaml`, `package.json`, `tsconfig`, Vitest or Nuxt configuration, Prisma schema, migration, `tests/setup/` or shared-helper change in the incoming list (the one test helper that came in, `autobyteus-ts/tests/unit/memory/direct-compaction-harness.ts`, is another package's and no ticket test imports it).
- Lists: `TEST-CATALOG.md` did not change on the base, but the incoming set adds 8 test files, so `pnpm check:test-catalog` runs. No phone-probe case id list, migration order or other list is involved.
- Guides: `RELEASE.md`, `TESTING.md`, `DESIGN.md` and `TEST-CATALOG.md` are the same blobs as on the old base (`5c1795228add`, `298591eb8d7f`, `d142f0abb7b7`, `511d94380e05`); `GLOSSARY.md` changed (`875afa5f2c7a`, a Memory entry, not the private-network entries the ticket's docs reading depends on; checked again in the docs sync).
- Release path: the ticket changes `autobyteus-server-ts` only: not one of the four SDK packages. The SDK workflow's path filter (`autobyteus-application-*`, `scripts/application-sdk/**`, its own workflow file, `pnpm-lock.yaml`) matches none of the ticket's paths, so RELEASE.md's "Application SDK packages (npm) > Dry run" does **not** apply, no branch push is needed and the push to `personal` starts no SDK run. `autobyteus-server-ts` stays at 0.1.1; no manifest, lockfile or workflow file is in the diff. The base's own ticket prepared a beta; that is its release, not this ticket's: AC-004 and DEC-005 forbid a release, tag, publish or version change here.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates | Run on the merge commit (the integrated state now) and again on the final merge commit: strict `pnpm check:module-cycles` first, with `origin/personal` contained in HEAD (expect API/E2E's counts: server src 83/673/77 to 83/672/76, 306/1944/114 to 306/1943/113, 397/2485/134 to 397/2484/133; totals 91/226/260 to 90/225/259; `private-network <-> services` gone at depths 1 to 3; 0 new; exit 0); `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (the product diff against the base is the two paths). |
| 1, typechecks | **Rerun, both.** TypeScript came in (20 `autobyteus-ts` sources, one server source, test files), and the server typecheck reads `autobyteus-ts` through its build, so `pnpm -C autobyteus-server-ts typecheck` (its `prepare:source` rebuilds `autobyteus-ts` and the two SDKs from the merged tree) and `pnpm -C autobyteus-web typecheck` run on the merge commit and are compared with the baselines API/E2E recorded (server 0 production errors and 848 test-file errors in 275 files; web 0 and 85 in 35 files). The expected difference is zero. |
| 2 (both) | Files in both sets | None. |
| 3 (ticket tests on an incoming file) | The ticket's `node-info.test.ts` and its neighbours | No test of the ticket reads an incoming file, but the private-network unit folder is the ticket's own layer and runs on the integrated tree for the price of a minute: `pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network` plus the two settings files API/E2E added to its picked set (`tests/unit/services/settings/server-settings-service.test.ts`, `tests/unit/api/graphql/types/settings/server-settings.test.ts`): 11 files, 114 tests at the head (see the plan note below). The two NAS-08 cases fail in any container on the base too (FU-001, API-05f). A different result from API-06b (112 passed, 2 known failures) would be new. |
| 4 (incoming tests on a ticket file) | Incoming tests that exercise `node-visibility.ts` | None found (see above). |
| 5 (environment) | Lockfile, dependency versions, config, setup, helpers | None came in. |
| 6 (lists) | Test catalog | `pnpm check:test-catalog` (group 1). |

Everything API/E2E ran stands on `7e539c2497`: API-03 (inventory and scope), API-04 and API-04b (module graph, equal to the designer's SD-01), API-05 (typecheck, unit layers), API-06 (base parity and test names), API-07 (25 mutants, 23 killed; five type drifts caught), API-08 and API-09 (emit equal to the base: 2378 of 2378 `.js` files byte-identical), API-10 (the private-network two-server E2E on the built server, PN-01..PN-10), API-11 (the journey J1..J11 over one built server), API-12/13 (remote-collaboration and settings layers), API-14 (web typecheck), API-15 (others, known reds), API-17 (the scratch trial merge with strict cycles), API-18 (Secret Gate). The architecture review and code review passes stand. The merge's product diff is the same two files with the same content, and nothing the ticket's code reads changed.

Not run by anyone: the gated mDNS integration test (`RUN_LOCAL_NETWORK_MDNS=1`; the loopback-only sandbox cannot carry multicast, and the test never constructs `NodeVisibility`), `peer-background-task-status` (its gate is off), `peer-host-refused` (needs `lvh.me` DNS), the web probe `native-video-node.mjs` (ffmpeg and a phone), any OS, CPU or Node version but Linux aarch64 and Node v22.23.5, and any live provider.

## Plan note (21:49 UTC, after the first group-3 run)

I first described the group-3 set as the `tests/unit/private-network` folder alone with "the 110 base names plus the 4 new ones". That was wrong: API/E2E's 110 (base) and 114 (head) names are its picked set of 11 files, which is the folder (9 files, 58 tests) plus the two settings files above. The folder alone ran first (`g3-private-network-unit`: 9 files, 58 tests, 56 passed, the same two NAS-08 failures); the full picked set then ran (`g3-picked-set-merge`) so that its count compares with API-06b. Both logs are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Built outputs

The strict module-cycle check reads committed trees only and refuses uncommitted source-like files; the two untracked generated `dist/` folders in the worktree are build output (the check ignored them in earlier rounds; if it refuses, it runs in the final merge's clean worktree instead, and the result is recorded as such). They are not staged.

## Refresh before the push

The base moves often. Delivery fetches again after the records are written, before the merge, and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
