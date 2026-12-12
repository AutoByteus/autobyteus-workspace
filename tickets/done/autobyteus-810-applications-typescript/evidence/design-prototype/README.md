# Design prototypes (autobyteus-810, SR-003)

Run in a scratch starter made with the published devkit 0.2.0 (`/tmp/ab810/proto`), TypeScript 5.9.3, Node 22.23.1, vitest 3.2.7.

- P1 typed handlers and calls: `sdk/backend-types.ts`, `sdk/frontend-types.ts`, `src/backend/*`, `src/frontend/*`; `npx tsc -b` exit 0 with every `@ts-expect-error` satisfied (undeclared input is `unknown`; `document` in backend is an error; unknown query name, wrong field, missing input, wrong result type are errors; the untyped default keeps today's `string` names and `unknown` results).
- P1b layout: root `tsconfig.json` (references only), `tsconfig.base.json`, `tsconfig.backend.json`, `tsconfig.frontend.json`; tsserver maps `src/backend/*` (tests included) to the backend project and `src/frontend/*` to the frontend project.
- P2 declared tools and settings: `declared-types-sdk/index.d.ts` (stand-in for the backend SDK, module `@proto/backend-sdk`) + generated `.autobyteus-types/application-declarations.d.ts` from `application.decl.json`; typed tool input (required, optional, enum, array), undeclared tool handler refused, settings typed (default → non-null, choice → union, multiChoice, secrets by key); without the generated file the same code compiles untyped.
- P3 `p3-worker.mjs`: `process.setSourceMapsEnabled(true)` in-process maps a bundle's stack to `pricing.ts:6`.
- P4 `p4-load.mjs`: `autobyteus-app.config.ts` loaded through esbuild (bundle, packages external) and a data-URL import.
- P5 `src/backend/index.test.ts` + `src/backend/testing/create-test-handler-context.ts`: `vitest run` 2 passed; a missing context part fails with a named message.
