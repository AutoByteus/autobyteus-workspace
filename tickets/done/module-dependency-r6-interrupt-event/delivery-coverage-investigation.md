# Delivery coverage investigation · autobyteus-98 Round 6 (autobyteus-99) · module-dependency-r6-interrupt-event

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the integrated base). Written 2026-12-14 10:15 UTC, after the base merge and before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/module-dependency-r6-interrupt-event` |
| Ticket head before the merge | `fe5546ad2ec8efcaba8734eac1a2b99f35347f22` (API/E2E's Pass at `c3b686476e` and `fc7801c79b`, plus its docs-only `fe5546ad2e`, which edits `follow-ups.md` only). Validated product commit: `7c57d3bb8e`; the product tree is identical across `560aae86da`, `c261b2da56` and `7c57d3bb8e` |
| Bootstrap base (merge-base) | `64ff07346de643917c4cc99997f19f278c03044e` |
| New base `origin/personal`, fetched 10:11 and 10:12 UTC | `f386c171d3309e7760da1848fb05b5db63853d22` (15 commits, 3 merges: autobyteus-840 Windows first-start restart and records, then the release version bump `1.5.17-beta.3`) |
| Integration | `git merge --no-ff origin/personal`, no conflict, no checkpoint commit needed (tracked tree clean). Merge commit `caa54c3a131e92c4e17e58d2a69b7f737d4c0655` (parents `fe5546ad2e`, `f386c171d3`) |

## Sets

- **Own** (`git diff --name-only <merge-base> <ticket head before the merge>`): 135 paths. 6 are product: `autobyteus-ts/src/memory/turn-interruption-trace.ts` (new owner module), `autobyteus-ts/src/memory/memory-manager.ts`, `autobyteus-ts/src/memory/operation-boundary-trace.ts`, `autobyteus-ts/src/agent/loop/agent-turn-runner.ts`, `autobyteus-server-ts/src/agent-memory/domain/tool-result-interruption.ts`, and the new `autobyteus-server-ts/tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts`. 129 are this ticket's folder.
- **Incoming** (`git diff --name-only <ticket head before the merge> <merge commit>`; identical to old base to new base): 58 paths. 48 in `tickets/`; 10 outside: the Windows first-start view and setup (`autobyteus-web/components/windowsSetup/WindowsFirstStartView.vue` and its spec, `autobyteus-web/electron/windows/windowsSetup.ts`, `wslHost.ts` and their specs), the two localization files `windowsSetup.ts`, `autobyteus-web/docs/electron_packaging.md`, and `autobyteus-web/package.json`. **No `autobyteus-ts` file and no `autobyteus-server-ts` file.**
- **Both:** none. No conflict was resolved.

## Reads that decide the groups

- No incoming source, test or script file mentions `turn-interruption-trace`, `AgentTurnInterruptedEvent`, `operation-boundary-trace`, `tool-result-interruption`, `memory-manager`, `agent-turn-runner` or `OPERATION_BOUNDARY` (`git grep` over the incoming non-ticket source and test files at `origin/personal`).
- The ticket's own tests are core memory, agent and LLM suites and server memory, run-history and work-journal suites. None imports a `windowsSetup`, `wslHost` or `WindowsFirstStartView` file, and the incoming files import nothing from core memory or the server's memory modules.
- Environment inputs: `pnpm-lock.yaml` unchanged; the only `package.json` change is `autobyteus-web` (`1.5.17-beta.2` to `beta.3`, nothing else), which is not an environment change. No `tsconfig`, vitest, Nuxt, Prisma, migration, test setup or helper file changed.
- Lists: none of `TEST-CATALOG.md`, `released-migration-order.json` or `mobile-shell-case-ids.mjs` changed, and the ticket adds one test file inside an existing catalog folder (`tests/unit/agent-memory/`), so `pnpm check:test-catalog` is the one list check.
- Guides: `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `GLOSSARY.md` and `TEST-CATALOG.md` did not change since the bootstrap.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates on the merge commit | Run: strict `pnpm check:module-cycles` against the fetched base; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; **both typechecks** (`pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-web typecheck`: TESTING.md "Both typechecks", the ticket changes core and server TypeScript and the base changed web TypeScript); `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (product diff against the new base is the six files). |
| 2 | Files in both sets | None. |
| 3 | The ticket's own tests that exercise an incoming file | None: incoming code is Windows first-start setup in the web app only. The new agreement test and the core and server suites do not reach it. |
| 4 | Incoming tests that exercise a ticket file | None found (first read above). The web typecheck compiles the server source for the web's cross-package tests, so a type break in the ticket's server file would show there. |
| 5 | Execution environment | None. |
| 6 | Lists | `pnpm check:test-catalog` (group 1). |

## Stands, with the commit it passed on

Everything API/E2E ran stands on `7c57d3bb8e`: API-02 to API-05 (fresh-start server typecheck and build, the 13-check built probe, the deploy layout), API-06 (inventory), API-07 (the real native interrupt differential, byte-identical to the base), API-08 (replay and journal 2x2), API-09 (whole core memory, agent and LLM suites), API-11 (server memory, run-history, work-journal), API-11b (the agreement test), API-12 (six single-site mutations, each caught), API-13 (`others`), API-10 (module cycles `--ticket`). The merge changed none of the six product files and no `autobyteus-ts` or server file, so none of these inputs changed. A merge of 15 commits is not a reason to rerun them.

Not run by anyone: `pnpm release:test` (design: not applicable), live-provider and live-runtime E2E, the gated work-journal perf test, the LM Studio file, episodic-catalog E2E (own gate), `web-probe` native-video-node, web feature tests, desktop packaging, other runtimes' interrupt flows.

## Built outputs

The typechecks' `pretypecheck` step rebuilds core and the SDK packages from the merged tree, so no stale `dist/` is used. No other built output is used by the planned cases.

## Refresh before the push

The base moves fast (15 commits in about 2 h 20 min since my last push at 07:54 UTC). Delivery fetches again after the records are written and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
