# TypeScript For Applications: Report (autobyteus-810)

Date: 2026-12-12 · Solution Designer · Evidence: [investigation-notes.md](investigation-notes.md) (E-01..E-14), probe app in [evidence/](evidence/)

## 1. Short answer

You can already write an application in TypeScript. The starter's two source files are `.ts`, the docs' code samples are TypeScript, and the SDK's type declarations are sound: they pass TypeScript's strictest settings with no errors. It "feels like JS" because **nothing ever checks the types**, and **at the boundaries that matter the types are `unknown`**:

- A starter project has no `tsconfig.json` and no type-check command. `build`, `validate` and `dev` accept code with type errors and ship it.
- A backend query or command can't declare the type of its input (TypeScript rejects it under strict settings). The page's calls to its own backend return `unknown`, and a misspelled query name compiles.
- When a backend handler throws, the developer sees only the message. A stack trace would point into the generated `entry.mjs`, not the `.ts` file.
- Two of the three example applications (Brief Studio, Socratic Math Teacher) have JavaScript frontends. The config file is `.mjs`.

None of this needs a new package format or a change to how AutoByteus runs applications. The one exception is error reporting (point 4 in section 4).

## 2. What I did

I created a starter with the **published** devkit 0.2.0 (`npx --package @autobyteus/application-devkit@0.2.0 autobyteus-app create`) in a scratch folder (`/tmp/ab810`) and installed it with pnpm. I then wrote a small notes app in TypeScript: frontend, backend, a shared types file, an agent tool, a React/TSX page. I checked it with `tsc`, with TypeScript's language server (what VS Code uses), with `build`/`validate`, and at runtime with `start` and `dev`. The runtime checks used a **copy** of the released AutoByteus 1.5.16-beta.5 with data in the scratch folder. Your running AutoByteus and its data were not touched, and the copy has since been deleted.

## 3. What works and what does not (evidence)

| # | What a TypeScript developer does | Result | How established |
| --- | --- | --- | --- |
| 1 | Runs `npx tsc` in a new starter | Prints tsc's help. There is no project to check | Reproduced (E-01) |
| 2 | Puts a type error in the backend and the page, runs `pnpm build`, `pnpm validate` | Both succeed: "Package is valid" | Reproduced (E-02) |
| 3 | Adds a strict `tsconfig.json` and checks the unchanged starter | No errors, including inside the SDK's own types | Reproduced (E-03) |
| 4 | Writes `getNote: async (input: { id: string }) => …` in the backend | **Error TS2322**: the handler must accept `unknown`. The repository's own Computer Desk app works around this with `input: unknown` and manual parsing | Reproduced (E-04) |
| 5 | Calls `applicationClient.backend.query('listNotez')` (typo), or a command with a wrong field | Compiles. Every result is `unknown`, so the page has to cast (`as Note[]`) | Reproduced (E-05) |
| 6 | Same calls through a type-only layer keyed on the backend's own definition (`typeof backend`) | Typo, wrong field and missing input are all caught. A `Date` correctly arrives as `string`. **Feasible without changing runtime code** | Reproduced at type level (E-06) |
| 7 | A backend handler throws at `pricing.ts:6` | The caller gets only `{"detail":"unknown sku: zzz"}` and no log has the stack. The built bundle's stack says `entry.mjs:8`. With source maps it says `pricing.ts:6` | Reproduced + measured (E-07, E-08) |
| 8 | Saves a type error while `pnpm dev` runs | `dev` rebuilds, restarts and serves it. No type error is shown | Reproduced (E-09) |
| 9 | Opens the starter in an editor | The editor flags plain type errors, but with loose defaults. The command line shows nothing, so the editor and the command disagree | Reproduced with the language server (E-12) |
| 10 | Writes the page in React + TSX | Works once the tsconfig sets `"jsx": "react-jsx"`. Without that setting the build still succeeds but emits code that needs a global `React` (fails in the browser) | Reproduced; browser failure inferred from the output (E-11) |
| 11 | Imports `node:fs/promises` in the backend | `tsc` error: the starter has no `@types/node` (the repository's own apps add it) | Reproduced |
| 12 | Writes the config in TypeScript (`autobyteus-app.config.ts`) | Not loaded: the name `.mjs` is fixed. The `.mjs` has a JSDoc type, so the editor still helps | Read (E-10) |
| 13 | Declares an agent tool or settings fields | Their declarations live in `application.json`. The tool handler gets `Record<string, unknown>`, and settings values aren't typed by key | Read (E-13) |
| 14 | Wants to unit-test a handler | No test setup, example or fake-context helper. The handler context has 8 parts to fake | Read (E-14) |

The backend handler **context** (storage, agents, notifications, configuration, computers…) is already fully typed. That part is good.

## 4. What is missing for "a developer who wants TypeScript is happy"

Ordered by value. Sizes are Small / Medium / Large. "npm" means a published package change, which needs your word. "release" means an AutoByteus release, which also needs your word.

| # | In the developer's words | Size | What changes where |
| --- | --- | --- | --- |
| **G1** | "My types should be checked: a `typecheck` command, and `build` should stop on a type error, like Vite and Next.js." | Small | **Starter** (devkit template, npm): `tsconfig.json` set up for the page (browser) and the backend (Node), `@types/node`, a `typecheck` script, `build` runs it first. **Docs**: a "TypeScript" section (tsconfig, shared types folder, React/TSX `jsx` setting, Node types). The SDK release check (`verify-packed`) also type-checks the starter. Existing projects are unaffected until they add a tsconfig |
| **G2** | "Let me type my query's input, and let my page call my backend with types: a typo or a wrong field should be red." | Medium | **Contracts + backend SDK** (types only, npm): handlers may declare their input, and `defineApplication` infers it. **Frontend SDK** (types only, npm): the backend client can be typed by the backend's definition through a type-only import, with results as they arrive over JSON (a `Date` becomes a `string`). No runtime or contract-version change; untyped use keeps working. **Starter and docs** show it. Docs state that a declared input type is not validated at runtime |
| **G3** | "While `pnpm dev` runs, show me type errors when I save, without blocking the reload." | Medium | **Devkit** (npm): `dev` runs the type check beside the rebuild and prints errors in the terminal |
| **G4** | "When my backend throws, show me the stack with my `.ts` file and line." | Medium | **Devkit** (npm): source maps for `dev` (`build` off by default, opt-in, so a package doesn't carry its source). **Host** (release): the application worker enables source maps and writes a handler error's stack, through the existing secret redactor, to the worker log and the `dev` terminal. The caller's answer stays message-only |
| **G5** | "The examples I copy from should be TypeScript." | Medium | **Repository only** (no npm): Brief Studio's and Socratic Math Teacher's frontends converted to TS, and their type check covers the frontend too. Computer Desk switches to typed inputs and calls (G2) |
| **G6** | "My agent tool's input and my settings should be typed from what I declared." | Medium | **Devkit** (npm): generate a `.d.ts` from `application.json`'s `agentTools` and `configurationFields`. **Backend SDK** (types): use it for the tool input and settings values |
| **G7** | "Let me write the config file in TypeScript." | Small | **Devkit** (npm): also load `autobyteus-app.config.ts` (Node 22.18+ reads it natively), and the starter uses it |
| **G8** | "Show me how to unit-test my handlers in TypeScript." | Medium | **Backend SDK** (npm): a test helper that builds a fake handler context. **Starter**: one example test and a `test` script. **Docs** |

Also found (not TypeScript, recorded in [follow-ups.md](follow-ups.md)): FU-001, `build` ships an unminified, development-mode frontend bundle (a React page: 1.26 MB); FU-002, each source change in `dev` restarts the whole engine, printing about 200 log lines.

## 5. Recommendation

**Build G1–G5 and G7 in this ticket.** Leave G6 and G8 as listed later options.

- G1–G3 remove what makes TypeScript "feel like JS": unchecked types and `unknown` at every boundary. G1 alone is small and gives the biggest change in how the starter feels.
- G4 is what developers notice first when something breaks. It needs an AutoByteus release, which autobyteus-789 needs too (below).
- G5 matters because developers copy the examples. G7 is cheap and removes the visible `.mjs`.
- G6 and G8 are real but help fewer developers. They can follow once the typed foundation exists.

The whole package is roughly **Medium–Large**: four packages, the starter, docs, three example apps and one host change, each piece Small or Medium. It changes public type declarations but no package format, stored data or contract version. If you agree, the same ticket goes on to requirements approval, design, implementation, tests and docs as usual.

## 6. How it fits with autobyteus-789 (Lead Radar chat panel)

autobyteus-789's design adds a chat panel entry to the frontend SDK and changes `application-client.ts`, `application-client-transport.ts` and the contracts' `index.ts`. G2 touches the same files. 789 also cuts the frontend SDK contract 6 → 7 at a **new SDK minor version**, published with an AutoByteus release on your word.

Proposal, so you decide once:

1. **Build 810 after 789's SDK changes are merged into `personal`.** This avoids two teams editing the same files. 810's investigation is done and its design can start meanwhile.
2. **One npm publication and one AutoByteus release for both, if 810 is ready before 789 publishes.** Otherwise 810 goes into the next SDK minor version. G2 is type-only and backward compatible, so it doesn't need a contract cut of its own.
3. The chat panel's new API is typed by its own design. With G2, an app's own backend calls next to the panel are typed too.

I could not read autobyteus-787 (SDK cleanup) because of the task scope rule. If it also changes the SDK, the PM may want to sequence it with these two.

## 7. Decisions for you

| ID | Question | My recommendation |
| --- | --- | --- |
| DEC-001 | Build it? Which scope? | Yes: G1–G5 + G7 (section 5). G6, G8 later |
| DEC-005 | Publication and release timing with 789 | Build after 789's SDK merge. Publish both in one SDK minor version and one AutoByteus release when the timing allows (section 6). Nothing is published or released without your word |

Decided by me within your direction (you can override): DEC-002, `build` stops on a type error once a project has a tsconfig. DEC-003, source maps on in `dev`, off by default in `build`. DEC-004, typed inputs are type declarations, not runtime validation, and the docs say so. DEC-006, the starter keeps plain DOM (no framework) and the docs show React/TSX.
