# Delivery Coverage Investigation (rerun plan after the base refresh)

Written before any delivery check ran, at 2026-12-14 20:5x UTC, right after the merge below and before the first command of the plan. Results are in `release-deployment-report.md` (section "Integration refresh and rerun plan") and `evidence/DEL-*.log`.

## Commits

| Item | Value |
| --- | --- |
| Bootstrap base (merge-base with `origin/personal`) | `2a697882e3493be3b0a62ad779542493ad2f7c52` |
| Validated candidate (ticket head before the merge; code commit `4f386fb71d`, test commits `3c05fa1a95`, `480a142e40`; the rest is ticket records) | `874df6e41fa267789fee4c6501b19e47e5b21eaf` |
| Latest tracked base (`git fetch origin personal` at 20:41 UTC) | `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2` (89 commits ahead of the bootstrap base, 78 without merges) |
| Integration method | `git merge --no-ff origin/personal` into the ticket branch (project default; no rebase policy). No conflict. `HEAD^1` = the validated candidate, `HEAD^2` = the latest base; the incoming-set md5 equals the base diff's |
| Merge commit (the integrated state under check) | `98c9fdcead6dec7dd348ec3c71ecd3517e77297a` |

## The three sets (TESTING.md "Rerun by impact")

- **Own** = `git diff --name-only 2a697882e3 874df6e41f`: 46 non-ticket files and 46 ticket-record files. Non-ticket: 21 product files (`autobyteus-ts/src` memory, llm and agent-loop modules, `autobyteus-server-ts/src/memory-sync/shared/memory-sync-path-policy.ts`), 20 test files, 5 documents (`autobyteus-ts/docs/agent_memory_design.md`, `autobyteus-server-ts/docs/**` x3, `GLOSSARY.md`).
- **Incoming** = `git diff --name-only 874df6e41f 98c9fdcead` = `git diff --name-only 2a697882e3 5b7bc71aea` (md5 of the sorted lists equal): 710 files, 596 of them archived tickets under `tickets/done`, 113 non-ticket files (51 product source files: server runtime-installs, computers, update-notifications, `persistence/file/atomic-*-sync.ts`, `build-studio-server.ts`; web settings/notifications; devkit `src`; `autobyteus-ts/src/llm/api/gemini-llm.ts` and `src/utils/gemini-helper.ts`; 29 test files; docs; `TESTING.md`, `DESIGN.md`, `TEST-CATALOG.md`, `GLOSSARY.md`; `autobyteus-web/package.json` version line).
- **Both** = `GLOSSARY.md` only (the ticket adds a "Pinned media" entry and a clause; the base adds 21 lines elsewhere). Git merged it with no conflict; no file was resolved by hand, so there is no product decision in the merge.

No incoming file is `pnpm-lock.yaml`, a `tsconfig`, a `vitest`/Nuxt config, `tests/setup/**`, `tests/e2e/helpers/**`, `test-support/**`, the Prisma schema, a migration or a contract package; `.github/` and `released-migration-order.json` are untouched.

## The plan (groups as TESTING.md numbers them)

Import closures were computed with `python3 -I /tmp/ab102-del/closure.py` (relative imports, `~/`, and `autobyteus-ts` specifiers mapped to `autobyteus-ts/src`); the scripts and lists are kept in `evidence/DEL-scripts/`.

| Step | What | Why | Command | Result |
| --- | --- | --- |  --- | --- |
| 1 Cheap gates | strict `pnpm check:module-cycles` against the fetched `origin/personal`; both typechecks; `codegen:check` runner; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:test-catalog` | TypeScript changed on both sides; GraphQL operations and `autobyteus-web/generated/graphql.ts` changed on the incoming side; every merge | see the report | filled in the report |
| 1 not run | `pnpm check:contract-dist` | no contract package changed on either side (`grep` of both lists: 0) | — | Not applicable |
| 2 Both | `GLOSSARY.md`: read the merged text; no duplicate term, no broken link | the one file both sides edited | `git diff` of the file against both parents | filled in the report |
| 3 Own tests that exercise an incoming file | the ticket's durable built-server file `autobyteus-pinned-media-built-server.e2e.test.ts` (PM102-E2E-001..003), on a server rebuilt from the integrated tree | the closure shows it is the only own test that reaches an incoming file (through the `autobyteus-ts` barrel: `gemini-llm.ts`, `gemini-helper.ts`); and it starts the whole built server, which loads the incoming `build-studio-server.ts`, runtime-install and update-notification code at startup. 001 runs under `iso`; 002/003 are live Anthropic (vault key, outside `iso`, Haiku default) | `vitest run <file> --no-watch` | filled in the report |
| 3 stands | the other 19 own test files (18 `autobyteus-ts`, 1 server unit): their closures reach no incoming product file | `closure.py` over `own tests` x `incoming product files` printed one test only | — | stands with the commit they passed on (`4f386fb71d`; test file `480a142e40`) |
| 4 Incoming tests that exercise a ticket file | `autobyteus-ts/tests/unit/llm/api/gemini-llm-helper-transport.test.ts` (reaches `media-payload-formatter.ts`) and `autobyteus-ts/tests/unit/llm/api/llm-endpoint-requests.test.ts` (reaches the four renderers and `media-payload-formatter.ts`) | the ticket changed those modules (the sync `await` change and the formatter) | `vitest run <files>` in `autobyteus-ts` | filled in the report |
| 4 stands | 13 incoming server unit/e2e files that reach ticket files only through the whole-library barrel or the GraphQL schema import (update notifications, runtime installs, computers): they load the ticket's files and call none of the changed functions | `closure.py` over `incoming tests` x `own product files`; reading what each drives | — | stands with their own tickets' results; the integrated build in step 3 starts the same server code |
| 5 Environment | none changed | no lockfile, config, setup, helper or Prisma file in the incoming set | — | stands |
| 6 Lists both sides add to | none: no phone-probe case IDs, no `released-migration-order.json`, no registry list | incoming set has none of them | — | stands |

Stands, with the commit it passed on: every API/E2E case of `api-e2e-execution-coverage-report.md` (API-01..API-10) and every implementation check (IMP-01..IMP-12) not named above, recorded against code commit `4f386fb71d` and the test file commit `480a142e40`. `git diff --name-only 4f386fb71d 874df6e41f -- . ':!tickets'` is the one durable test file; the merge changes none of the ticket's own product files (`git diff --name-only 874df6e41f 98c9fdcead` lists none of the 21 own product files).

## Delivery-owned checks that always run (RELEASE.md)

Secret Gate on the ticket branch range before its first push and on the merged state before pushing `personal`; licensing and artifact hygiene before the final commit; the checks before a beta tag (desktop signing readiness, `scripts/check_secrets.sh <previous tag>..HEAD`, the release smoke, the extensions catalog check, the applications listing check) on the merged `personal` state. SDK dry run: not applicable (the ticket changes none of the four application SDK packages; incoming SDK-devkit changes belong to their own tickets).
