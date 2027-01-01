# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-1028-application-templates`
- Request / ticket: Task `autobyteus-1028`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; read in full 2027-01-01 (one comment), and again before approval and before the handoff
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1028-application-templates`
- Repository mode: `Git`
- Task worktree / branch: the workspace root, `codex/autobyteus-1028-application-templates`
- Resolved base: `origin/personal` @ `e2b11d6e4c06ec619629a4e901e94d849df26c3a`
- Finalization target: `origin/personal`
- Bootstrap result: worktree created, `pnpm install --frozen-lockfile` and the four SDK builds succeeded (2027-01-01)
- Bootstrap blocker: none
- Current solution revision ID: `SR-008`
- Authorities read (2027-01-01): `references/requirements-engineering.md`, `ticket-scope.md`, `reality-check.md`, `finding-the-cause.md`, `design-principles.md`, `project-documents.md`, `handoff.md`; repository `DESIGN.md`, `TESTING.md` and `RELEASE.md` (Application SDK packages), `GLOSSARY.md` (Applications, Starter)
- Skill files updated on 2027-01-01 (`SKILL.md`, `ticket-scope.md`, `reality-check.md`, `design-principles.md`) were read again; nothing here had to change for them
- Investigation status: complete

## Initial Request And Clarifications

- Original request (the user, relayed in the Task): "Our application build tool must work with React and View as well. It's extremely important. React with TypeScript, View with TypeScript, you know. Otherwise, it's quite limited ... the users are limited with what kind of front-end technology they can choose." "the goal is that with this template, and with those commands, they can immediately bring up a vertical AI application and install this application inside the software itself, then they can immediately experiment with it. In the sample template we want to make it really easy. It has a sample UI, and the fundamental things should always be there, the agent itself as well, so that they can really experiment with it."
- Clarification (Task comment, 2027-01-01): "We have to make our tools better ... what kind of front-end framework you want to use; we provide those templates; based on them there is a very simple application which can be brought up super quickly, and then continue to iterate."
- Clarification (the user in the conversation with the Solution Designer, 2027-01-01): "So basically the goal is that I can just from the terminal, right? ... select template. ... there's a sample vertical AI application. And that is a template. ... We have two, right? One is like socratic mathematics and the other one is briefing or something. We can make the briefing as a template and it supports two, right? ... on the terminal, I can basically start one, use different templates. I remember earlier we can deploy, right? We can install to the software as well." This replaced SR-001's third template, its task-list sample and installing only through the page.
- Clarifications (the user in the same conversation, 2027-01-01): "I open my terminal ... How do I create one application based on a certain template? Give my application name. And then I can install this application in the software. Then I can see it immediately." On Node.js: "it's their responsibility because they are developers". On publishing: "We keep it like it is, but ... we can create a follow-up ticket for maybe in the future". On the whole journey: "I'm satisfied with the process you described."
- Constraints: public repository, no private application named, invented data; nobody uses the tool yet, so built applications need not shape the design; no rewriting of existing applications; no release without the user's word; look at the local branch `codex/vertical-ai-application-sdk-experience`, do not merge it.
- Initial ambiguity: what happens to today's starter; what the sample does; how the page is built. Answered by DEC-001 to DEC-012.

## Product And Domain Understanding

- Product area: the application devkit (`autobyteus-app`), its starter and the developer guide.
- Actors: application developers; the SDK release owner.
- Terminology: the project `create` writes is called "starter" in the guide, README and tests; `GLOSSARY.md:256` defines **Starter** as the program in a Docker image that runs the node's server. New text says *application template* (what `create` copies) and *project* (what it writes).

## Source Log

| Date | Type | Exact Source / Command | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2027-01-01 | Code | `autobyteus-application-devkit/src/package/frontend-builder.ts` | How a page is built | One fixed esbuild call: entry → `app.js`, every non-TypeScript file copied as is; no plugins, no CSS import handling | REQ-005 |
| 2027-01-01 | Code | `src/type-check/project-type-check.ts`, `project-type-check-watch.ts` | Type check | Resolve `typescript/bin/tsc` from the project, spawn `tsc -b` | REQ-004 |
| 2027-01-01 | Code | `src/development/application-project-watch.ts:36-52` | What `dev` watches | Manifest, devkit config candidates, the four source folders | REQ-006 |
| 2027-01-01 | Code | `src/template/template-materializer.ts` | How `create` works | One folder `templates/basic`; `TEMPLATE_ROOT` (`dist/templates/basic`) never exists, always falls through to `SOURCE_TEMPLATE_ROOT`; placeholders are replaced only in listed extensions | Design |
| 2027-01-01 | Code | `src/paths/application-project-paths.ts` | Who uses the page entry paths | `sourceFrontendEntryPoint` and `sourceFrontendEntryHtml` are read only by `frontend-builder.ts` | Design |
| 2027-01-01 | Code | `scripts/application-sdk/application-sdk-release.mjs:33,104-110,160-167,194`, `verify-packed-packages.mjs:125-135,262-330` | Who reads the template | One template path; the tarball's required files; creates, installs, checks one starter per package manager | REQ-009 |
| 2027-01-01 | Code | `scripts/module-cycles/source-index.mjs:30,35-42,104-116` | Who reads the template | Reviewed list of package roots; two manifests with the same name stop the check; every template is named `__PACKAGE_NAME__` | Design |
| 2027-01-01 | Code | `autobyteus-server-ts/tests/architecture/others/application-framework-boundaries.test.ts:1614-1615` | Who reads the template | Inventory: number of `.vue` files (34) and `templateProfiles` (1) | Design |
| 2027-01-01 | Code | `scripts/test-catalog/catalog.mjs:241`, `scripts/check_licensing.py`, `LICENSING.md` | Who reads the template | Already cover every folder under `templates/` | None |
| 2027-01-01 | Code | devkit tests | Who uses the starter's content | 8 files create it; they use its layout, `src/frontend/app.ts` and its icon, not its queries. The suites that run a real engine give their own built package, so the starter's agent is never started there | Tests get a plain project of their own |
| 2027-01-01 | Code | Branch `codex/vertical-ai-application-sdk-experience` (31b1719ae8) | The Task asks to look at it | Starters `basic`, `react-vite` and `vue-vite` over a shared `common` folder, `create --template` with `basic` as default, a small assistant agent. Written for older SDK contracts and part of a much wider change. Taken from it: the project's own Vite builds the page. Not taken: the `common` folder (every reader here treats a template as a complete project) and the silent default | Not merged, not deleted |
| 2027-01-01 | Doc | `docs/custom-application-development.md:130-215,250,290-318,1137`; devkit `README.md`; `templates/basic/README.md` | What developers are told | One starter; "React or other JSX" is three settings by hand; Studio mode is described as a working way to install; `:1137` tells computer-application developers to use `pnpm dev:studio` | REQ-010 |
| 2027-01-01 | Doc | `RELEASE.md` Application SDK packages; `TESTING.md:53,85` | Release checks | A branch push that touches these paths runs `verify`; text says "the starter" | Update both |
| 2027-01-01 | Code | `autobyteus-server-ts/docs/design/node_access_model.md` (NA-1); `autobyteus-web/shared/embeddedServerClientEndpoint.ts:2` | `dev --host studio` | Every request to a node needs a credential, loopback included; the desktop app's node listens on 29695 | REQ-011, REQ-012 |
| 2027-01-01 | Code | `autobyteus-server-ts/src/node-access/services/local-control-socket.ts` | A way into the running AutoByteus without a credential | One line in, one JSON line out; file mode 0600 in a 0700 folder, so only the node's own account; `access-code` and `vpn-start`, anything else `UNKNOWN_REQUEST`; 512 bytes, 5 s; `close()` waits for open connections | REQ-011 |
| 2027-01-01 | Code | `application-package-command-service.ts:52-101,282-306`, `application-catalog-transition-service.ts`, `application-import-path.ts` | What installing a folder is | The folder is linked where it is; its package ID comes from the path; a reload first stops the running application and keeps its data; a package file needs the owner's yes, a folder does not | DEC-008 |
| 2027-01-01 | Code | `compositions/build-studio-server.ts:347-460`, `node-access-composition.ts:184-196`, `application-orchestration-startup-gate.ts:53` | Order at the start | The socket opens before the application services exist and before they are ready; the node access is first used at `:449`. The lifecycle's `awaitReady()` throws before the recovery begins (`application-platform-lifecycle.ts:148-165`); the startup gate's method of the same name waits, but never settles when the lifecycle is held (corrected after AR-003) | Design |
| 2027-01-01 | Code | `autobyteus-web/electron/appDataPaths.ts`, `electron/server/windowsServerManager.ts` | Where the desktop app keeps its data | `~/.autobyteus/server-data`; on Windows the server runs in its own Linux | REQ-011 |
| 2027-01-01 | Code | `applications/brief-studio/` | The user names it as the template | About 3,950 lines: researcher and writer, GraphQL, five migrations, artifact recovery | DEC-003 |
| 2027-01-01 | Code | `autobyteus-web/pages/applications/index.vue:246-266`, `stores/applicationsPageStore.ts:58-88`, `stores/applicationStore.ts:182` | How the page gets its list | Read at opening and by Refresh; Refresh also makes the node download the signed list. Other places already listen to the window's `focus` (`WslNetworkSetupCard.vue:116`) | REQ-014 |
| 2027-01-01 | Code | `RELEASE.md:831-913`, `.github/workflows/release-application-sdk.yml`, `scripts/application-sdk/*`, `scripts/check_licensing.py:39`, `scripts/tests/test_application_sdk_release_workflow.py:45,103`, `pnpm-workspace.yaml` | What a fifth SDK package touches | The workflow packs and publishes every tarball `verify-packed` keeps; the npm token covers the scope `@autobyteus/*`, so the owner has nothing to set up | DEC-009 |
| 2027-01-01 | Code, design review | `application-package-command-service.ts:74-94,287-313`; `application-catalog-transition-service.ts:101,195`; `application-reentry-service.ts:145-158`; `application-availability-service.ts` | What a package reload tells and repairs | It validates nothing and resolves for an invalid package; the reason of a blocked application is then in its availability record, that of an invalid one only in the catalog's diagnostic: the recovery replaces it in the record (`application-reentry-service.ts:101-114`; corrected after review round 2). A previously blocked application stays blocked unless `recoverPreviouslyInactive` is set, which only the single-application repair does. Reproduced by the reviewer (ARCH-REV-001) | UC-018 |
| 2027-01-01 | Test | `application-reload-repair.e2e.test.ts:166-211` | Is an application without a signed-in runtime blocked? | No: it is `ACTIVE` and its setup is shown; only a definition error blocks. So "cannot use this build" never means a missing sign-in | UC-018 |
| 2027-01-01 | Code | `autobyteus-web/stores/applicationStore.ts:182-231,297-317`; `pages/applications/index.vue:58` | A failed read | The records stay in the store and `error` is set; the page shows the error instead of the list. A change of node clears records and error, so a kept list is never another node's | AC-022 |
| 2027-01-01 | Code | `scripts/application-sdk/verify-packed-packages.mjs:92-330`; `scripts/module-cycles/source-index.mjs:86-140` | Rules for an SDK package | Needs `src/` with a source file, `dist/index.js`, nothing else in the tarball; every package of the set is expected in the created project; only the contracts are overridden | AR-005 |
| 2027-01-01 | Doc | `docs/custom-application-development.md:259-292` | How publishing works today | `release` writes the file and prints the entry; the developer hosts the file and opens a pull request on `AutoByteus/autobyteus-applications`; checks, then a maintainer signs the list | DEC-011, FU-003 |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Supported Trigger Or Governing Contract | Current Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 | User | `create --template react` / `vue` | No current supported behavior | — | `src/commands/create.ts` | High |
| UC-004 | User | `autobyteus-app create <dir> --id --name` | Writes `templates/basic` | Page shows status and echo; no agent | `templates/basic/` | High |
| UC-005 | User | `typecheck`, `pack`, `release` | Declarations written, then the project's `tsc -b` | An error stops the build | Source log | High |
| UC-006 | User | `pack`, `validate`, `release` | esbuild page + esbuild backend → package | React works by hand, Vue not at all | Source log | High |
| UC-007 | User | `dev` | Build, host, browser; rebuild on change; `tsc -b --watch` beside | A failed rebuild keeps the last package | `src/development/` | High |
| UC-008, UC-009 | User | Applications page → Install from file or folder; ⋯ → Reload | Installs the folder's package; uses the folder where it is | "After you rebuild it, choose Reload in the application's ⋯ menu." (dialog text) | P-6, P-7 | High |
| UC-010 | User | `dev` without a signed-in runtime | Standalone host names the slot and reason, `dev` ends | — | P-8 | High |
| UC-011 | User | An existing project without the new field | As UC-005 to UC-007 | — | `applications/*`, `tests/fixtures/starter-0.2.0` | High |
| UC-012 | Operational | `application-sdk:version`, `verify-packed` | One template | — | Source log | High |
| UC-013 | User | Guide and README | One starter | — | Source log | High |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- `templates/<name>/` folders (two complete projects), read by the materializer, the release script, `verify-packed`, the module-cycles check, the architecture boundary test, the test catalog and the licensing check.

### Structural Surfaces

- The devkit config (`ApplicationDevkitFrontendConfig`), the CLI's `create`, the page build, the type check and its watch, the project watcher.

### Potential Structural Impacts

- External contract: the devkit's public config type and the CLI gain a choice; the exported `materializeApplicationTemplate` needs a template. The application package format does not change (Confirmed: the assembler, manifest writer and validators need no change).
- Security: a third request on the node's local control socket (REQ-011). It gives nothing the account does not have: the same socket gives out an access code with full rights.
- Persistence, deployment: absent. Vite runs code from the project (its config and plugins) on the developer's machine, as the project's `autobyteus-app.config.ts`, `vitest` and `tsc` already do.

## Runtime, Probe, Or Reproduction Findings

Machine: macOS 26 arm64, Node 22.23.1, npm 10.9.8, AutoByteus 1.5.24-beta.1, packed SDK 0.11.0 with the prototype devkit. All on 2027-01-01.

| ID | Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| P-1 | Prototype projects in `/tmp/ab1028/pkgs` | React and Vue projects from nothing | `create`, install, `typecheck`, `test`, `build`, `validate` succeed | Reproduced | REQ-001 is feasible | `evidence/design-prototype/` |
| P-2 | `vite build <frontendDir> --config … --base ./ --outDir … --emptyOutDir` as a child of the devkit | Page build | 0.3 to 0.8 s per build; `index.html` with a relative module script; React 333 kB, Vue 182 kB. In the devkit's own process a rebuild takes 70 ms, but Vite sets `NODE_ENV=production` there, which the host started from it would inherit | Measured | Child process | `evidence/design-prototype/vite-frontend-builder.ts` |
| P-3 | Real installs | npm 10.9.8; pnpm 10.28.2, 11.29.2, 12.31.0, both templates with vitest 5.1.2 | Install, `typecheck`, `test`, `build` pass in all 8. No approval beyond today's `allowBuilds: esbuild`. With vitest 4.1.12 npm 10 crashes on install (`reading 'edgesOut'`, known from autobyteus-810); 4.0.x installs but has a critical advisory | Reproduced | vitest `^5.1.2` | Scratch, results here |
| P-4 | Type errors put into the prototype | `.tsx`; `.vue` script; an expression in a Vue template | `tsc -b` / `vue-tsc -b` name file, line and column; `vue-tsc -b --watch` reports and clears under `dev` | Reproduced | REQ-004 | Results here |
| P-5 | `dev` standalone with the real Codex runtime, `gpt-6.1-terra` | Goal → tasks → tick → chat → restart → start over | First tasks after 6 to 7 s; data kept after a restart; both templates | Reproduced | REQ-003 | `evidence/react-first-page.png`, `react-standalone-wide.png` |
| P-6 | Isolated desktop AutoByteus (`pnpm --silent isolated-app start`), install from the folder | The same in the real application page (origin `null`) | Installed, entered, planned; a chat message marked one task done and removed one; both templates | Reproduced | REQ-005 | `evidence/vue-in-autobyteus-narrow.png` |
| P-7 | The React package rebuilt, then ⋯ → Reload | New build | AutoByteus answered "Reloaded". The page was not reopened after it in this probe | Partly reproduced | AC-003 covers the rest | Results here |
| P-8 | Runtime signed out | `dev` | Ends with `Application setup is required: react-tasks/slot:planner: Codex App Server authentication is unavailable: no logged-in account.` | Reproduced | REQ-008 | Results here |
| P-9 | `dev --host studio` against the isolated app, and with its default address | Install by the command | HTTP 401 (the devkit sends no credential); its default `http://127.0.0.1:8000` is not where a desktop app listens (29695) | Reproduced | DEC-005, REQ-011, REQ-012. It contradicts the Task's statement that this path works | Results here |
| P-10 | Architecture boundary test, licensing check and test catalog with `templates/react` and `templates/vue` in place | Readers of the templates | Boundary test 26/26 after the two inventory numbers; the others pass unchanged | Reproduced | Change inventory | Results here |
| P-12 | `check:module-cycles` and its tests in a scratch clone: (a) both templates beside `basic`; (b) both, with `basic` removed | The reviewed package list | (a) exit 0, tests 89/89, when placeholder package names are not registered. (b) exit 0, no new pairs, with one rule for any `templates/<name>` and `templates/basic/src` out of `REQUIRED_ROOTS`; 4 of 89 tool tests fail only because their fixtures name `templates/basic`. A new template in `REQUIRED_ROOTS` makes the comparison impossible (exit 2), because the base revision lacks it | Reproduced | Change inventory | Results here |
| P-13 | `npx @autobyteus/application-devkit --help`; `pnpm dlx` of the same with pnpm 10.28.2, 11.29.2, 12.31.0; npm registry lookup | Starting a tool without installing it, as `npm create` and `pnpm create` do | Runs on all four; `esbuild`'s install script stops none of them. `@autobyteus/create-app` is not taken | Reproduced (the create package itself does not exist yet) | REQ-013 | Results here |
| P-14 | Throwaway container of `autobyteus/autobyteus-server:beta`, the image the Windows Linux is built from, as its user `vncuser`, Node 22.23.5, npm 10.9.9 | Create, install and build a project with devkit 0.11.0 inside that Linux | Works without `NODE_ENV`; with `NODE_ENV=production`, which AutoByteus runs with there, npm installs 4 packages instead of 58 and the build ends with `autobyteus-app: not found` | Reproduced in the image; not run on Windows; that the built-in terminal inherits the variable is read from the code | FU-004 | Results here |
| P-11 | `npm audit` in a new React project | Security of a fresh install | None from the template's own versions; 1 low and 2 high from the devkit's `esbuild` 0.27 and `tar` | Measured | QR-002, FU-002 | Results here |

- Temporary diagnostics: the prototype's devkit changes and templates were in the worktree; reverted, `git status` shows no product change. Scratch folder `/tmp/ab1028`; the isolated instance is stopped and its data removed.
- Reproduction for implementation to start from: none (new behavior); the prototype in `evidence/design-prototype/` is a tested starting point.

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version | Relevant Behavior | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| vite | 8.4.6 | `vite/package.json` resolvable, `bin.vite`; `public/` copied to the output root; CSS and assets from imports | P-2 | New major |
| @vitejs/plugin-react, @vitejs/plugin-vue | 6.4.0, 6.1.2 | Work with Vite 8 | P-1 | — |
| react / vue | 19.3.1 / 3.5.49 | — | P-1 | — |
| vue-tsc | 3.4.5 | `-b`, `-b --watch --preserveWatchOutput`; needs TypeScript 5 | P-4 | — |
| @clack/prompts | 1.9.1 | Terminal choice list, text with a suggestion, yes/no, Ctrl-C reported as cancel; MIT, four small dependencies, Node 20.12+ | npm registry, 2027-01-01 | — |
| SDK chat panel | 0.11.0 | `mountAgentChat({ roomFor })` adds 400 px on the right of a page wider than 900 px; below that it is a sheet of `min(58dvh, 520px)` at the bottom | Prototype | The page must leave room itself when narrow |

## Persisted Data And State Facts

Not affected: a template's own new database (`src/backend/migrations/001_create_briefs.sql`) is created in new applications only.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. The user asked for a very simple sample.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval Applicability |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/design-prototype/react/`, `vue/` | Solution Designer | Tested projects to start the templates from | REQ-003 | REQ-001, REQ-003 | Current | Evidence, not normative |
| `evidence/design-prototype/devkit-src.patch`, `vite-frontend-builder.ts` | Solution Designer | What the devkit prototype changed | REQ-004, REQ-005 | — | Superseded by the design spec where they differ | Evidence |
| `evidence/react-first-page.png`, `react-standalone-wide.png`, `vue-in-autobyteus-narrow.png` | Solution Designer | The sample page running | REQ-003 | AC-007 | Current | Illustrative |
| `follow-ups.md` | Team | Follow-ups | — | — | Current | N/A |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| R-1 | Risk | The small Brief Studio and the install request end to end were not prototyped | REQ-003, REQ-011 | The same parts ran with the task-list sample (P-5, P-6); both halves of the install run today (Source Log); AC-003 to AC-005 and AC-017 run them | Open for implementation |
| R-2 | Risk | A later minor of a template's dependency breaks new projects | Ranges, not a lockfile, as today | `verify-packed` at each SDK change and release | Accepted |

## Architecture Investigation Findings

- The application package is the boundary: everything after `ui/` exists is the same for both page builders (`package-assembler.ts`, `validation/`).
- Three project tools would be found and started the same way: `tsc`, `vue-tsc`, `vite`; today `project-type-check.ts` and its watch each spawn with `process.execPath`.
- A starter created inside the devkit's test folder resolves packages by walking up to the devkit's own `node_modules` (`tests/helpers/starter-toolchain.mjs`). If "is `vue-tsc` resolvable?" chose the checker, every template would use `vue-tsc` there. The project's `package.json` naming it is the reliable signal.
- Vitest reads the project's `vite.config.ts` by itself, so the templates need no second config (P-3: `test` passed).
- Inline source maps (`dev`) push the React file over Vite's 500 kB warning; the prototype's `chunkSizeWarningLimit: 4000` silences it.

## Requirement Implications

P-9 changed the plan: the Task assumed `dev --host studio` installs an application. It does not, and SR-001 therefore installed through the Applications page. The user then asked for the terminal explicitly, so the ticket now adds the install command and repairs that mode (DEC-005, REQ-011, REQ-012).
