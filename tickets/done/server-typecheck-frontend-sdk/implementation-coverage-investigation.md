# Implementation Coverage Investigation · server-typecheck-frontend-sdk

Written before the change and before any check ran (TESTING.md "Choosing the path", step 3). Base `origin/personal` `b8485fcf1b`. Reviewed design: SR-002, architecture review `ARCH-REV-001` Pass (10/10, no findings). Standing user rules DEC-004 (independent architecture and code review) and DEC-005 (finalize without asking, no release) apply.

## 1. What changes, and what must still work

| Item | Change | Reader (verified with `git grep`) |
| --- | --- | --- |
| `autobyteus-server-ts/tsconfig.tests.json` | Add `compilerOptions.paths` with the frontend SDK's three public entries (`.`, `./computer-screen`, `./agent-chat`) → their `src` files. Extend the header comment. | `autobyteus-server-ts/scripts/typecheck.mjs:23` is the only reader outside `tickets/`. |
| `TESTING.md` row "Server typecheck" (line 41) | One sentence: the tests project reads `@autobyteus/application-frontend-sdk` from its source, so the gate needs no frontend SDK build. | Documentation. |

- Changed behavior: how the **server tests** project of the server type gate resolves `@autobyteus/application-frontend-sdk` (today: the SDK's unbuilt `dist` → TS2307 on a clean clone).
- Must still work, unchanged: the **server src** project (`tsconfig.build.json`, untouched); the baseline (848 test-file errors in 275 files, `typecheck-baseline.json`, untouched); the production-file rule (0 errors, so a real misuse of the SDK in `graphql-client.ts` must still fail the gate); the web typecheck (a different gate); the server build, vitest and the Docker/desktop release paths, which never read this file.
- Disappears: the dependence of the gate's result on whether a developer built `autobyteus-application-frontend-sdk` earlier.
- Build input: `**/tsconfig*.json` is a build input in TESTING.md "Fresh-start build", so the clean-clone proof applies (AC-001). The build-only release run (`release:test`) is **not** required here: the architecture reviewer accepted the design's reasoning (no release path runs the server typecheck, verified again below) and told me not to run it.

## 2. Path trace (entry → shared code → consumers)

1. `pnpm -C autobyteus-server-ts typecheck` → `pretypecheck` (`pnpm prepare:source`: core, contracts, backend SDK, Prisma client; not the frontend SDK) → `scripts/typecheck.mjs` → shared `scripts/typecheck-gate/run-typecheck-gate.mjs`.
2. Gate projects: `server src` (`tsconfig.build.json`) and `server tests` (`tsconfig.tests.json`, extends the build config, `rootDir ".."`, `noEmit`).
3. `tests/integration/application-backend/brief-studio-imported-package.integration.test.ts:129–137` imports `applications/brief-studio/frontend-src/generated/graphql-client.ts` and, by literal path, `autobyteus-application-frontend-sdk/src/index.ts`. The client's `import type { ApplicationClient } from "@autobyteus/application-frontend-sdk"` resolves by package name to the SDK's `exports` → `dist/index.d.ts`. That file does not exist on a clean tree → TS2307, one production error.
4. After the change the package name resolves through `paths` to `src`, the same files the test already imports.
5. Other readers of the same path in the repository: none. Verified by `git grep -n "tsconfig.tests" -- ':!tickets'` (one hit, typecheck.mjs:23) and `git grep -n typecheck -- .github package.json scripts autobyteus-server-ts/docker autobyteus-server-ts/package.json` (only the server's three `typecheck*` script lines and the shared gate). No workflow, Dockerfile or release script runs the server typecheck.

## 3. Candidate tests, searched across layers (including gated tests)

Search terms: `tsconfig.tests`, `typecheck-baseline`, `typecheck.mjs`, `application-frontend-sdk`, `tsconfig` in tests.

| Candidate | What it drives and asserts | Decision | Why |
| --- | --- | --- | --- |
| `autobyteus-web/scripts/__tests__/build-release/typecheckGate.spec.ts` (group `build-release`) | The shared gate rules and exit policy with a fake compiler and a fake `tsconfig.json`; never reads `tsconfig.tests.json` | **Keep, not run** | The shared gate is unchanged. The real gate run (IMP-02/IMP-05) is the stronger proof of this change. |
| `autobyteus-server-ts/tests/architecture/build-release/server-package-contents.test.ts` (group `build-release`) | `npm pack --dry-run` of the server package lists no `tsconfig*.json` | **Keep, run (IMP-11)** | A tsconfig changed; this proves the packaged file list still carries none. Cheap. |
| `autobyteus-server-ts/tests/architecture/others/application-framework-boundaries.test.ts` (group `others`) | Reads `tsconfig.json` and `tsconfig.backend.json` of fixtures and apps; `application-frontend-sdk` only in fixture dependencies | **Keep, not run** | Reads no file this ticket changes. No import, dependency or package edge changes. |
| `autobyteus-server-ts/tests/integration/application-backend/brief-studio-imported-package.integration.test.ts` and the three sibling `*-ws` / `*-mount-route-transport` integration tests (group `app-sdks`, `app-runtime`) | Runtime behavior with the SDK compiled from source by vitest | **Keep, not run** | Runtime resolution is vitest's, not `tsconfig.tests.json`'s (no reader). Nothing at runtime changes. |
| `scripts/module-cycles/check.mjs` (group `build-release`) | Import graph; parses imports, not tsconfig resolution | **Keep, run (IMP-10)** | TESTING.md asks for it on clean commits; no import changed, so the expected result is 0 new. |
| Group `others` architecture tests | Whole-code-base rules | **Not run here** | No source, test or import changed. Left to API/E2E under "run on every ticket". |

No test is added, updated or removed: the product is a configuration of the gate, and the gate itself is the test. The proofs below are the executable acceptance checks of this ticket.

## 4. Acceptance checks (the proofs the reviewer named), each against a fresh clone

All runs use a **private network namespace with loopback only** and an empty scratch `HOME` (`iso`), `pnpm install --offline --frozen-lockfile` (no network; the store is the machine's). The server typecheck builds its own prepare output, so no manual build step is added anywhere. No user node, no real data, nothing on port 8001, no release, no `release:test`.

| Check | Criterion | What it proves | Pass condition |
| --- | --- | --- | --- |
| IMP-01 (a install, b gate) | Reproduction (design's E1) on the **pre-change** tree (`d44b38c773`, product code of base) | The gate fails on a clean clone before the change, so the later pass is caused by it | `production errors: 1`: TS2307 at `applications/brief-studio/frontend-src/generated/graphql-client.ts`; SDK `dist` absent before and after; exit 1 |
| IMP-02 (a install, b gate) | AC-001, UC-001, REQ-001 | Fresh clone of the ticket branch at the product commit, `pnpm install --frozen-lockfile` only, then `pnpm -C autobyteus-server-ts typecheck` | `production errors: 0`, test-file errors equal to the baseline (848 in 275), `PASS`, exit 0; `autobyteus-application-frontend-sdk/dist` absent before **and** after |
| IMP-03 | AC-003, UC-003, REQ-002 | On that clean tree, a temporary misuse of `ApplicationClient` in `graphql-client.ts` fails the gate as a **production** error at that file | exit 1, error at `graphql-client.ts`, counted as a production error; reverted (`git diff` empty in the clone) and never committed |
| IMP-04 (a SDK build, b gate) | AC-002, UC-002, REQ-001 | The same clone after `pnpm --filter @autobyteus/application-frontend-sdk build` | Same `PASS`, same counts (848 in 275, production 0); `dist` present before and after |
| IMP-05 | UC-002 (resolution, not only the count) | With the SDK `dist` present, `tsc -p tsconfig.tests.json --listFilesOnly --traceResolution` resolves the SDK package name to `src`, never to `dist` | `application-frontend-sdk` resolved to `…/autobyteus-application-frontend-sdk/src/index.ts`; 0 files of the program under the SDK's `dist/` |
| IMP-06 | DEC-003 (supplementary, not an acceptance criterion) | A temporary file importing all three entries resolves each to its `src` file, and a full check shows what reaching `/computer-screen` and `/agent-chat` costs today (the reviewer's novnc note, measured) | each name resolved to its `src` file; the full-check result is recorded as found |
| IMP-07 | Web typecheck once (TESTING.md "Both typechecks") | The web gate is unaffected | `pnpm -C autobyteus-web typecheck` PASS at its baseline (85 in 35, production 0) |
| IMP-08, IMP-09 | Gates before the release path (TESTING.md "Fresh-start build") | Licensing and hygiene scripts from the clone's root | exit 0 |
| IMP-10 | Module cycles | No import changed | `pnpm check:module-cycles --base b8485fcf1b`: 0 new |
| IMP-11 | Reach check | `server-package-contents.test.ts` still passes | exit 0 |
| IMP-12 | AC-004, REQ-003, REQ-004 | Scope oracle: `git diff --name-status b8485fcf1b..<product commit> -- ':!tickets'` lists exactly the two files; `git grep -n tsconfig.tests -- ':!tickets'` lists only typecheck.mjs; the diff of `tsconfig.tests.json` adds `paths` with exactly the three entries and no other key; the files the design says stay unchanged are unchanged | exact match |
| IMP-13 | Secrets | `scripts/check_secrets.sh <base>..HEAD` | exit 0 |

The handoff's Checks Run table carries each check's commit, environment and the exact lines to look for.

## 5. Gaps and what is not covered

- The `/computer-screen` entry maps to `src/computer-screen.ts`, which needs the ambient `src/novnc.d.ts` of the SDK. No server test reaches that entry today (only `.` is reached). If one ever does, the gate fails loudly on a clean tree, and the fix is to add that `.d.ts` to the tests project. Recorded as a note, no action now (architecture reviewer).
- A new public SDK entry needs a new mapping line. It fails visibly (TS2307) on a tree without the SDK `dist`, so it cannot pass silently (design risk R1).
- Not run, left to API/E2E or not required: server `test:unit`/integration (no runtime change), the build-only release run (accepted not applicable, DEC in design; reviewer told me not to run it), other operating systems.
