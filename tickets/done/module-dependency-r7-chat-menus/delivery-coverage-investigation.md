# Delivery coverage investigation · autobyteus-98 Round 7 (autobyteus-100) · module-dependency-r7-chat-menus

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the integrated base). Written 2026-12-14 12:44 UTC, after the base merge and before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/module-dependency-r7-chat-menus` |
| Ticket head before the merge | `df50ca3e3afb4ae45cc2d18a4bfcb21f39e43587`: API/E2E's Pass at `f3ddd442e9` and `f5ac7bffe6` (documents only) on the validated product commit `2edae06279`, plus `df50ca3e3a`, which edits `follow-ups.md` only (the FU-002 "Sent" cell). The product tree is identical to the implementer's `f1c24425b7` |
| Bootstrap base (merge-base) | `4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b` |
| New base `origin/personal`, fetched immediately before the merge (the merge commit is 12:41:48 UTC) | `eb703e6295ffa2da1808f85d30f4483272163d07` (API/E2E named `76002e753d`; the base has moved on since: 44 commits since the bootstrap base, 6 of them merges, of autobyteus-792, 839 and 840) |
| Integration | `git merge --no-ff origin/personal`, no conflict, no checkpoint commit needed (tracked tree clean). Merge commit `a48c0e19cc0a252072f83152f0c3f0ccd39afb9e` (parents `df50ca3e3a`, `eb703e6295`) |

## Sets

- **Own** (`git diff --no-renames --name-only <merge-base> <ticket head before the merge>`): 179 paths. 10 are product: the moved module at both paths (`autobyteus-web/components/chat/chatComposerMenus.ts` removed, `autobyteus-web/utils/chat/chatComposerMenus.ts` added; a 100 % rename), the spec `autobyteus-web/components/chat/__tests__/composer/chatComposerMenus.spec.ts`, and seven importers: `ChatTargetMenu.vue`, `ChatWorkspaceMenu.vue`, `run-settings/RunMemberRow.vue`, `RunSubjectHeader.vue`, `RunTargetSwitcher.vue`, `composables/agentInput/useComposerMentionMenu.ts`, `composables/chat/useChatComposerOptions.ts`. 169 are this ticket's folder.
- **Incoming** (`git diff --no-renames --name-only <ticket head before the merge> <merge commit>`; byte-identical to old base to new base, md5 of the sorted lists equal): 367 paths. 332 in `tickets/` (autobyteus-792, 839 and 840 records and archives); 35 outside it, none under `autobyteus-ts`, `autobyteus-server-ts/src` or the web app's `components`, `composables`, `stores`, `services`, `utils`, `pages` or `types`:
  - `autobyteus-web/electron/` (13: the Windows server manager, the WSL layer and host, the updater, and their specs);
  - `autobyteus-web/build/` (3: `build.ts`, new `wslLayerBundle.ts`, `windows/uninstall.nsh`), `autobyteus-web/scripts/__tests__/build-release/wslLayerBundle.spec.ts`, `autobyteus-web/docs/electron_packaging.md`;
  - `autobyteus-server-ts/docker/wsl/` (16 paths: the WSL layer scripts moved into `layer/`, so each counts once as removed and once as added, plus four `tests/*.mjs`);
  - a new root `.gitattributes` (LF for the WSL layer).
- **Both:** none. No conflict was resolved.

## Reads that decide the groups

- **Closure scan, the integrated tree** (`evidence/DR-scripts/closure.py` and `closure_all.py`, run from `/tmp` over the worktree: 983 web test files, following relative imports and the `~/` alias): 68 web tests reach a ticket product file, and all 68 are among the 131 specs API/E2E ran and passed on `2edae06279` (`evidence/API-05-web-specs-union.log`); 20 web tests reach an incoming file, all Electron or build specs; **no test reaches both**. The ticket's own test, `chatComposerMenus.spec.ts`, has a closure of 3 files and none is incoming. Each of the 14 incoming test files (four Docker `.mjs`, the Electron specs, `wslLayerBundle.spec.ts`) has a closure that holds no ticket product file.
- No web app source (`components`, `composables`, `stores`, `services`, `utils`, `pages`, `plugins`, `types`) imports an incoming `electron/` or `build/` file; the only non-Electron importers of them are build-release and desktop-shell specs.
- Environment inputs: `pnpm-lock.yaml`, every `package.json`, `tsconfig*`, vitest, Nuxt and Prisma configs, test setup and helper files: unchanged. `git diff --stat <old base> <merge>` over `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `GLOSSARY.md`, `TEST-CATALOG.md`, the lockfile, the two `package.json` and the three configs is empty.
- Lists: none of `TEST-CATALOG.md`, `released-migration-order.json` or `mobile-shell-case-ids.mjs` changed. The ticket adds no test file (its parity block is inside the existing spec), so the catalog check is the one list check (group 1).
- The web typecheck compiles the Nuxt app, **Electron main with its specs**, the build scripts and the cross-package tests, so the incoming Electron and build TypeScript is checked together with the ticket's files by the typecheck.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates on the merge commit | Run: strict `pnpm check:module-cycles` against the fetched base; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; **both typechecks** (`pnpm -C autobyteus-web typecheck`: the ticket changes web TypeScript and the incoming Electron and build TypeScript is in the same gate; `pnpm -C autobyteus-server-ts typecheck`: AC-004 names it and the cross-package tests compile web sources); `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (product diff against the new base is the ten paths above). |
| 2 | Files in both sets | None. |
| 3 | The ticket's own tests that exercise an incoming file | None (closure scan above). |
| 4 | Incoming tests that exercise a ticket file | None (closure scan above). |
| 5 | Execution environment | None. |
| 6 | Lists | `pnpm check:test-catalog` (group 1). |

A large merge is not a reason to rerun (TESTING.md). The 131 web specs, the rendered base-versus-HEAD comparison, the mutations, the phone bundle, the open-upward cases and the `others` group stand with the commit they passed on.

## Stands, with the commit it passed on

Everything API/E2E ran stands on `2edae06279`: API-01 to API-04 (fresh-start state, both typechecks, inventory and scope, cheap gates and `--ticket` module cycles), API-05 (131 web specs, 1,081 tests), API-06 (parity block against the module at its old path), API-07 (nine mutations; the two `filterTargets` survivors are FU-003), API-08 (cause of the mention probe's B03), API-09 (fixture probes, each red one rerun at the base), API-10 (rendered base-versus-HEAD differentials), API-11 (server build, production phone bundle, MSP-738-1), API-12 (open-upward U01 and U02), API-13 (`others`), API-15 (secrets). The merge changed none of the ten product files and no web app source, so none of these is reached by an incoming file. The CRR-001 and ARCH-REV-001 passes stand.

Not run by anyone: open-upward U03 to U06 (need a logged-in `claude` CLI), the runtime-error-transport probe (real-server AGY suite), `web-probe` native-video-node (ffmpeg, a device), `pnpm release:test` (design: not applicable), Electron and the desktop production build (no shell or build-input path changed by this ticket; the incoming Windows changes belong to autobyteus-840), a second platform or browser engine.

## Built outputs

The web typecheck's `prepare:shared-types` and `nuxt prepare` steps and the server typecheck's `pretypecheck` rebuild what they use from the merged tree, so no stale `dist/` is used. No other built output is used by the planned cases.

## Refresh 1 · 2026-12-14 12:49 UTC · the base moved by one commit while the first plan ran

My fetch after the first round of gates (12:49 UTC) found `origin/personal` at **`86b9de4161942a96b6085bc472e8c4d4271ec715`**, one commit past `eb703e6295`: `chore(release): bump workspace release version to 1.5.17-beta.4`. Written before any gate was rerun on the new merge.

| Item | Value |
| --- | --- |
| Integration | `git merge --no-ff origin/personal`, no conflict, tracked tree clean. Merge commit `584b3906e4d48c7bab669235fde4b1d145a3aab1` (parents `a48c0e19cc`, `86b9de4161`) |
| Incoming for this refresh (`git diff --name-only a48c0e19cc 584b3906e4`) | 1 path: `autobyteus-web/package.json`. The diff is one line, `"version": "1.5.17-beta.3"` to `"1.5.17-beta.4"` (checked with `git diff eb703e6295 86b9de4161`) |
| Whole incoming set since the bootstrap base | 368 paths (367 plus that one); the md5 of the sorted `git diff --name-only <ticket head before the first merge> <merge>` list equals the md5 of old base to new base |
| Own, both | Own set unchanged (179 paths); both: none |

Decision, by TESTING.md's groups, for the newly incoming commit only:

| Group | Decision |
| --- | --- |
| 1 | Rerun the whole-tree gates on `584b3906e4`: strict `pnpm check:module-cycles` against `86b9de4161` (the strict check must be on the final integrated commit), `python3 scripts/check_licensing.py` (the file is a `package.json`), `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog`, `scripts/check_secrets.sh origin/personal..HEAD`, `git diff --check` with the evidence folder excluded, and the scope oracle. |
| 1, typechecks | **Not rerun.** The new commit changes a version string in a `package.json` only: not an environment change (TESTING.md group 5: a version bump is not one), and no type depends on it. Both typechecks passed on `a48c0e19cc`, which holds every other file of the merged tree; the merge adds the one line. |
| 2 to 6 | None. No ticket file is in the incoming set, no test reaches `package.json`'s version (the closure scan found 0 tests in both sets), no lockfile or dependency changed, no list changed. |

## Refresh before the push

The base moves fast (30 commits since API/E2E's bootstrap, and one more fetch between API/E2E's report and mine). Delivery fetches again after the records are written and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
