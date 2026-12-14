# Delivery coverage investigation · autobyteus-98 Round 5 · module-dependency-r5-trace-types

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the integrated base). Written 2026-12-14 07:45 UTC, after the base merge and before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/module-dependency-r5-trace-types` |
| Ticket head before the merge | `e238c22144de289c4467d3bc943af5a5bb062ebf` (the commit API/E2E handed over; validated product commit `c12461563f`, reports in `6201340bcc`) |
| Bootstrap base | `a3492e07f06088b07ef7995d60f57806c3dcda52` (merge-base) |
| New base `origin/personal`, fetched 07:38 and 07:39 UTC | `c1610584f068378db92d18791448a48ca588f413` (234 commits, 11 merges: autobyteus-792 Windows in WSL, release version bump 1.5.17-beta.2, other tickets) |
| Integration | `git merge --no-ff origin/personal`, no conflict, no checkpoint commit needed (tracked tree clean). Merge commit `695a99b524b8994bf6522f3f2b829d90da78a0fa` (parents `e238c22144`, `c1610584f0`) |

## Sets

- **Own** (`git diff --name-only <merge-base> <ticket head before the merge>`): 124 paths. 4 are product: `autobyteus-ts/src/memory/llm-request-recovery-trace.ts` (new), `autobyteus-ts/src/memory/llm-request-recovery.ts`, `autobyteus-server-ts/src/agent-memory/domain/models.ts`, `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts`. 120 are this ticket's folder. No test, snapshot or config file changed.
- **Incoming** (`git diff --name-only <ticket head before the merge> <merge commit>`; identical to old base to new base): 836 paths. 635 in `tickets/`, 150 in `autobyteus-web` (settings, Electron server and Windows, localization, stores, chat, input), 36 in `autobyteus-server-ts` (Docker starter and WSL files, `computers/shared-folders`, `desktop-streams`, `node-desktop`, `remote-access`, `compositions/computer-composition`, their tests, docs), 3 in `scripts`, 3 in `autobyteus-application-devkit`, and `DESIGN.md`, `GLOSSARY.md`, `RELEASE.md`, `TESTING.md`, `TEST-CATALOG.md`, `.gitleaks.toml`, `.github/workflows/release-desktop.yml`, 2 docs. **No `autobyteus-ts` file.**
- **Both:** none. No conflict was resolved.

## Reads that decide the groups

- No incoming source or test file mentions `agent-memory`, `agent-work-journal`, `llm-request-recovery`, `MemoryRunTraceEvent`, `RawTraceItem`, `createRawTraceId` or `memory/llm-request` (`git grep` over the incoming source, test and script files).
- None of the ticket's unit and integration test folders (`tests/agent-work-journal`, `tests/unit/agent-memory`, `tests/integration/agent-memory`, `tests/unit/api/graphql/converters/memory`, `tests/unit/run-history`) imports an incoming source file, and no `src/agent-memory`, `src/agent-work-journal` or `src/run-history` file does.
- The ticket's three server E2E files (`tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts`, `tests/e2e/memory/memory/memory-view-graphql.e2e.test.ts`, `tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts`) call `buildGraphqlSchema()` and run GraphQL against it. They do not start the server through `build-studio-server.ts`. The static import closure of `src/api/graphql/schema.ts` (1,900 files, computed with a small import walker over `~/` and relative specifiers) contains four incoming source files (`computers/shared-folders.ts`, `desktop-streams/desktop-stream.ts`, `remote-access/domain/models.ts`, `remote-access/services/node-network-service.ts`) and both of the ticket's server product files. It does not contain `compositions/computer-composition.ts` or `node-desktop/node-desktop-availability.ts`. So these three files load incoming code and count as exercising it.
- Environment inputs: `pnpm-lock.yaml` unchanged; the only `package.json` change is `autobyteus-web` (version `1.5.17-beta.1` to `beta.2` and one `build:electron:windows` script line), which TESTING.md lists as not an environment change. No `tsconfig`, vitest, Nuxt, Prisma, migration, test setup or helper file changed.
- Lists: `TEST-CATALOG.md` gained two folder lines and a rewritten Electron-shell entry. `released-migration-order.json` and `mobile-shell-case-ids.mjs` are untouched. The ticket adds to no list.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates on the merge commit | Run: strict `pnpm check:module-cycles` against the fetched base; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; **both typechecks** (`pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-web typecheck`: TESTING.md "Both typechecks", and the base changed 150 web and 36 server files); `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (product diff against the new base is the four files). |
| 2 | Files in both sets | None. |
| 3 | The ticket's own tests that exercise an incoming file | Rerun the three server E2E files above, in one `vitest run`, on the merged tree. The unit and integration folders do not reach an incoming file, so they stand. |
| 4 | Incoming tests that exercise a ticket file | None found (first read above). The two typechecks cover the type surface of `MemoryRunTraceEvent` for every incoming test. |
| 5 | Execution environment | None. |
| 6 | Lists | `pnpm check:test-catalog` (group 1) is the only list check that applies. |

## Stands, with the commit it passed on

Everything else API/E2E ran stands on `c12461563f` (product tree identical to the reviewed `bfbb10975f`, `759e537556` and the handed-over `e238c22144`; the merge changed none of the four product files): API-02 to API-09 (the fresh-start gate, build, deploy layout, inventory, the journal byte differential, the core memory and agent-loop suites, the stored-record differential), API-11 and API-12 (journal, memory and run-history suites), API-13 (`others`), API-17 (mutation sensitivity). Core (`autobyteus-ts`) has no incoming file, so its results stand without exception. A large merge is not a reason to rerun them.

Not rerun, and not run by anyone: `pnpm release:test` (design: no release path), gated live-provider, scripted-AGY, restore-transport and live-runtime work-journal E2E, `codex-live-memory-persistence`, runtime-switch and context-files E2E, `web-probe` native-video-node, web feature tests, desktop packaging. Reasons are in the API/E2E report.

## Built outputs

The typechecks' `pretypecheck` step rebuilds core and the SDK packages from the merged tree, so no stale `dist/` is used. No other built output is used by the planned cases.

## Refresh before the push

The base moves fast (234 commits, 11 of them merges, landed between my last push at 06:33 UTC and the 07:38 UTC fetch). Delivery fetches again after the records are written and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
