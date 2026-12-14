# Investigation Notes · server-typecheck-frontend-sdk (urgent FU-001)

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk`, branch `codex/server-typecheck-frontend-sdk`, created right after `git fetch origin personal` from origin/personal `b8485fcf1bd67ed3160addd48419ec5e629d9bc2`.
- Scratch: `/tmp/sdfu1.TgLAIm` (fresh `git clone --no-local` of the base, `pnpm install --frozen-lockfile --prefer-offline` against the shared store, runs under `env -i PATH HOME=<scratch>`). Gate summaries kept in `evidence/SD-R0-base.log`, `SD-R1-optionB.log`, `SD-R2-optionA.log`, `SD-R3-negative.log` (the `[typecheck]` and error lines; R*-references below are these). Scratch removed.
- Abbreviations: S = `autobyteus-server-ts`, SDK = `autobyteus-application-frontend-sdk`.

## Initial Request And Clarifications

- FU-001 of autobyteus-98 Round 4 (`tickets/done/module-dependency-r4-trace-id/follow-ups.md`), marked urgent. It recurs from Round 3 and Round 2 (FU-001 each). Sent to the user on 2026-12-13.
- The user, 2026-12-14: "for urgent you should work on the urgent first … put the urgent in the tickets … and afterwards we continue to work … always make sure that your worktree based on the latest". So this is its own ticket, done before the next Task 98 round, on the latest base.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | Reproduced on the base. Fresh clone at b8485fcf1b, frozen install, `pnpm -C autobyteus-server-ts typecheck` (its `pretypecheck` runs `prepare:source`): `server src 0 errors`; `server tests 849 errors`; `../applications/brief-studio/frontend-src/generated/graphql-client.ts(1,40): error TS2307: Cannot find module '@autobyteus/application-frontend-sdk'`; `production errors: 1; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `FAIL`, exit 1. | Measured (R0-base.log) |
| E2 | How the file gets into the gate. S/tests/integration/application-backend/brief-studio-imported-package.integration.test.ts:129–137 imports `../../../../applications/brief-studio/frontend-src/generated/graphql-client.ts` (literal path; came with 2e976973bd, 2026-12-12) and, in the same function, the SDK **from its source**: `../../../../autobyteus-application-frontend-sdk/src/index.ts`. graphql-client.ts:1 is `import type { ApplicationClient } from "@autobyteus/application-frontend-sdk"`, a package name. That name resolves through Brief Studio's workspace link to the SDK's `exports["."].types` = `./dist/index.d.ts`, which a clean tree does not have. So the tests program already holds the SDK twice: source (from the test) and built declarations (from the client). The second is the one that fails. | Read |
| E3 | Why the gate does not build it. S/package.json:15 `prepare:shared` builds `autobyteus-ts`, `@autobyteus/application-sdk-contracts` and `@autobyteus/application-backend-sdk`, not the frontend SDK. The server does not depend on the frontend SDK (not in S/package.json). The integration suite's own prerequisites (S/scripts/integration-test-prerequisites.mjs) do build it, but `typecheck` does not run them. | Read |
| E4 | Reach. `git grep` for imports of `@autobyteus/application-frontend-sdk` by package name across applications, S and test-support finds them only in application frontend sources (brief-studio app.ts, brief-studio-runtime.ts, graphql-client.ts; computer-desk incl. `/computer-screen`; socratic-math-teacher). The server tests program reaches only graphql-client.ts, through E2. S `src` reaches none (the `server src` project has 0 errors on a clean tree, E1). | Read |
| E5 | The tests project has one reader. `tsconfig.tests.json` appears only in S/scripts/typecheck.mjs:23 (`git grep`, tickets excluded). vitest reads S/tsconfig.json through `vite-tsconfig-paths`; the build reads tsconfig.build.json (`"paths": {}`), which tsconfig.tests.json extends and does not change. graphql-client.ts's SDK import is `import type`, erased at runtime, so the integration test's runtime does not read it. | Read |
| E6 | No release path runs the server typecheck. No `.github` workflow, Dockerfile or shell script runs it (`git grep typecheck` over `.github`, Dockerfiles, `*.sh`: only archived ticket evidence scripts). The desktop build (`autobyteus-web` `build:electron`) runs the **web** typecheck. Its `tsconfig.cross-package-tests.json` lists seven web test files by name and compiles server source and fixtures through them. Neither the server's integration tests nor any application frontend is among them, and the web gate passes on the release runner today. | Read |
| E7 | SDK public entries (`exports`): `.` → `dist/index.d.ts`, `./computer-screen` → `dist/computer-screen.d.ts`, `./agent-chat` → `dist/agent-chat/index.d.ts`. Their sources exist: `src/index.ts`, `src/computer-screen.ts`, `src/agent-chat/index.ts` (SDK tsconfig.build.json: `rootDir src`, `outDir dist`, a one-to-one mapping). | Read |
| E8 | Option B probe (the tests project maps the package name to the SDK's source). In the clean clone, with no SDK `dist`, add to tsconfig.tests.json `paths` `{ "@autobyteus/application-frontend-sdk": ["../autobyteus-application-frontend-sdk/src/index.ts"] }` → `server tests 848 errors`; `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `PASS`, exit 0, 77.6s. | Measured (R1-optionB.log) |
| E9 | Option A probe (build the SDK, no mapping). Restored tsconfig, `pnpm --filter @autobyteus/application-frontend-sdk build` (2 s) → same PASS, production 0, baseline unchanged, 71.4s. | Measured (R2-optionA.log) |
| E10 | Coverage is kept under option B. Three-entry mapping (E7), no SDK `dist`, and a probe line appended to graphql-client.ts: `export const probeMisuse = (c: ApplicationClient) => c.definitelyNotAMethod();` → `graphql-client.ts(172,56): error TS2339: Property 'definitelyNotAMethod' does not exist on type 'ApplicationClient'`; `production errors: 1; test-file errors: 848 in 275 files`; `FAIL`. The client is checked against the SDK's real type, not an `any`. Probe reverted. | Measured (R3-negative.log) |
| E11 | The SDK's own imports (`@autobyteus/application-sdk-contracts`) resolve from the SDK's folder to the contracts package's `dist`, which `prepare:shared` already builds. This was already so through the test's source import (E2). Option B adds no new build output read. | Read; consistent with E8 |
| E12 | Rule texts that describe the gate. TESTING.md:41 says the server typecheck checks src and the test files "under the build type policy" and "builds the shared packages first". S/tsconfig.tests.json:2–3 says "src and tests under the build policy (tsconfig.build.json)". | Read |

## Persisted Data And State Facts

None. Tooling only; no stored data, no runtime behavior.

## Supplemental Artifact Inventory

None needed.

## Assumptions, Unknowns And Risks

- R1: a later test could bring in an application file that imports another SDK entry. The three-entry mapping (E7) covers every public entry. A new SDK entry would need its own line; a missing one fails visibly with TS2307 in the gate on any tree that lacks the SDK `dist`.
- R2: a future server **production** file importing the frontend SDK would be checked by the `server src` project (tsconfig.build.json), which this change does not touch, and would need the server to declare the dependency. Out of scope; not reachable today (E4).

## Requirement Implications

- The gate's result must not depend on whether the frontend SDK was built. Its type coverage of the Brief Studio client must stay (E10). No build or release path may change (E5, E6).

## Notes For Architecture Design

- Option A (build in the gate's prepare). To keep DESIGN.md rule 12's "one owner", it would go into `prepare:shared`. That also runs before `pnpm build` and `pretest` and in the server Docker build (`prebuild`). Every server build would then build a package the server does not use, and the change would need the build-only release run. Adding it to `pretypecheck` alone would make a second build list.
- Option B removes the read of the SDK's build output instead of building it (DESIGN.md rule 5). It gives the program one view of the SDK (the test already uses source, E2). It touches a file with one reader (E5) that no release runs (E6).
- Rejected: hiding the import behind a computed or non-literal specifier (design principle 13: a computed import is a finding); excluding the file, `@ts-ignore`, or a baseline entry (it is a production file; coverage would be lost).
