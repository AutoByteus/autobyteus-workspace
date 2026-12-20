# Investigation Notes · autobyteus-140 (Task 98 Round 30) · fastify-limit-to-config

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/fastify-limit-to-config`, branch `codex/fastify-limit-to-config`, created right after `git fetch origin personal` from origin/personal `b05034e85703167ac44083b747d2bf19f66daaf8` (includes Round 29).
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md, repository `DESIGN.md` (rules 11, 12), `TESTING.md`. Precedents: Rounds 27–29 (a file moved to its owner; whole-file and whole-folder dead-code checks; untouched siblings → follow-up).

## Initial Request And Clarifications

- **User:** standing direction for Task 98 ("you decide, same approach, slowly and steady"); 2026-12-16: "Let's continue".
- **Task autobyteus-140** (part of 98), IN_PROGRESS, created by /project_task_manager from my measured proposal (verbatim, with /tmp/r30-SD-01-measure.log attached; copied here as evidence/SD-01-measure.log). Done when: merged on personal, verified with my gates, cleaned up, follow-ups recorded; no release (the #882 hold is lifted, which authorizes none). The Project Task Manager recorded the plan to run the dead-exports sweep as a tool-driven pass over whole modules, timing my call. My run cannot read part Tasks; the text is as pasted (2026-12-20).
- **Correction to the proposal:** 11 test files import the moved file, not 10 (E5).

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **The pair.** credential-proxy → api: one line, `S/src/credential-proxy/credential-proxy-local-server.ts:4` `import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../api/fastify-runtime-config.js";`, used at :31 (`fastify({ logger: false, routerOptions: { maxParamLength: … } })`). No other credential-proxy file imports api. api → credential-proxy: 7 imports (`api/graphql/types/integrations.ts:8,9,14`, `api/graphql/types/skills.ts:16`, `api/rest/remote.ts:9,10`, `api/rest/index.ts:3`): api's legitimate use of a feature. | grep, rank scan (SD-01) |
| E2 | **The file.** `S/src/api/fastify-runtime-config.ts` is one line: `export const SERVER_ROUTE_PARAM_MAX_LENGTH = 4_096;` (from 48a66844f9, the hosted application platform). It is the router's route-parameter limit for every Fastify server the node runs. | Read, git log |
| E3 | **Source users** (4): `S/src/credential-proxy/credential-proxy-local-server.ts:4` (the credential proxy's loopback listener), `S/src/compositions/build-studio-server.ts:16` (the studio server), `S/src/compositions/build-standalone-application-server.ts:7` (the standalone application server), `S/src/agent-tools/mcp/agent-tools-mcp-local-server.ts:5` (agent-tools' local MCP server). None is in api. | grep |
| E4 | **The owner.** `S/src/config/` holds the node's configuration values (AppConfig, setting parsers, limits such as `received-file-size-limit-setting.ts`, `logging-config.ts`). It imports only secret-management (one module). All 4 source users already import config (credential-proxy 3 files, agent-tools 4, compositions 8), so no module edge is added. `config/index.ts` re-exports only AppConfig, AppConfigError, DurableAppConfigWriteResult, AppConfigProvider, appConfigProvider; the other config files are imported directly, so the barrel does not change. | ls, grep, Read |
| E5 | **Test users** (11, import path only), under `S/tests/`: `integration/application-backend/application-backend-rest-ws.integration.test.ts:13`, `integration/application-backend/brief-studio-imported-package.integration.test.ts:47`, `integration/application-backend/application-backend-mount-route-transport.integration.test.ts:8`, `unit/api/rest/app-runtime/application-backends-execution-resource-configurations.test.ts:3`, `unit/api/rest/app-runtime/application-backends-prefix.test.ts:3`, `unit/api/rest/app-config/application-configuration.test.ts:3`, `unit/api/rest/app-pages/application-pages.test.ts:24`, `unit/api/rest/app-pages/application-link-settings-route.test.ts:3`, `unit/api/rest/app-pages/application-page-phone-pass.test.ts:22`, `unit/api/rest/app-pages/application-page-computers.test.ts:9`, `unit/api/rest/app-pages/application-owner-actions-route.test.ts:9`. | grep |
| E6 | **Overlap check.** No other server-wide Fastify router option exists in src; the `bodyLimit` constants are per route and owned by their routes (`api/rest/memory-sync.ts`, `application-package-files.ts`, `remote.ts`, `extensions.ts`). No second definition of the route-parameter limit. | grep `maxParamLength`, `bodyLimit`, `fastify(` |
| E7 | **Measured on this base** (SD-01, throwaway worktree `/tmp/exp-r30` on `b05034e857`): `check.mjs --ticket` → server d1 83/665/64 → 83/664/63; d2 307/1966/109 → 306/1963/109; d3 399/2516/129 → 398/2513/129; totals 78→77, 221, 255; 0 new pairs; gone: `api <-> credential-proxy` (d1); **review: no finding**. | run (SD-01) |
| E8 | **Typecheck and declaration emit** (SD-01): production 0; tests 845 in 274 files (baseline 845 in 274); PASS. `tsc -p tsconfig.build.json --declaration --emitDeclarationOnly` exit 0. | run (SD-01) |
| E9 | **Emitted JavaScript** (`ts.transpileModule`, `module: ESNext`, ES2022, comments removed; base → trial, unified diff): `config/fastify-runtime-config.ts` identical to `api/fastify-runtime-config.ts`; each of the 4 importers differs only in its import line's specifier. The `export` drop of E11 is type-only and emits nothing. | run (SD-01) |
| E10 | **Tests** (SD-01): the 22 unit and integration files importing a touched file or exercising the credential proxy's listener: 124 passed, 8 failed. The 8 (in `application-backend-mount-route-transport`, `application-backend-rest-ws`, `brief-studio-imported-package`, `standalone-application-server` integration tests) fail identically on the base (same names): `applications/brief-studio/dist/importable-package` is not built in a throwaway worktree. TESTING.md (In-repository applications) gives the build: server build, devkit build, `pnpm install --frozen-lockfile --offline`, then the app's `build`. Environment, not the change. | run on trial and base (SD-01) |
| E11 | **Whole-file dead-code check of the touched files:** `fastify-runtime-config.ts` (its export has 4 source and 11 test users); `build-studio-server.ts`, `build-standalone-application-server.ts`, `agent-tools-mcp-local-server.ts`: no export without an outside user; `credential-proxy-local-server.ts`: `CredentialProxyLocalServerRoutes` (:12) is used only at :30 (the constructor's parameter type) → in scope: drop `export`, keep the type (as Round 29 SR-004; declaration emit keeps a local alias, E8). | grep (SD-01) |
| E12 | **Whole-folder check, untouched siblings** of `S/src/config/`, `S/src/credential-proxy/` (folder root), `S/src/agent-tools/mcp/`: 73 heuristic flags (SD-01 "untouched siblings"): exports used only in their own file, and exports whose only outside users are tests (to verify one by one: several are production seams used in their own file, as `composeExtensions` in compositions). `S/src/compositions/` is already Round 29 FU-001. → FU-001, for the dead-exports sweep. | grep script (SD-01) |
| E13 | **Build inputs.** `git grep fastify-runtime-config` outside `S/src` and `S/tests`: only `test-results/` build logs (records of old builds). Nothing in `docker/`, `scripts/`, any `package.json` or docs. DESIGN.md rule 12 is not triggered. | git grep |
| E14 | **Requirement-change test:** a change to the route-parameter limit for the node's servers touches `config/fastify-runtime-config.ts` only; none of api, credential-proxy, agent-tools or compositions owns it. | Analysis |

## Persisted Data And State Facts

- Nothing stored changes.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Candidate ranking, users, owner facts, trial diff, cycle check, typecheck, declaration emit, emitted JS, whole-folder dead-code check, tests on trial and base | Evidence only |

## Assumptions, Unknowns And Risks

- None. A one-line file moved; emitted JS identical apart from 4 specifiers (E9).

## Requirement Implications

- One file moved; 4 source importers and 11 tests take the new path; one type loses `export`.

## Notes For Architecture Design

- A piece in the wrong module (design principle 11): a constant every Fastify server of the node shares, kept in the HTTP API module, which makes a feature's own listener depend on api. It moves to the node's configuration.
