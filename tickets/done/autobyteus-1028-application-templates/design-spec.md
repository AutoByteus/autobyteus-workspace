# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-008`
- Approved requirements baseline: `requirements-doc.md` at SR-007: approved by the user on 2027-01-01 at SR-005 ("I'm satisfied with the process you described", Solution Designer's conversation); UC-018 and DEC-013 added by the Solution Designer within that direction, the user informed
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md` (same folder)
- Authorities read (2027-01-01): `references/design-principles.md`; repository `DESIGN.md`
- Conflicts between project and general principles: none

## Current-State Read

`autobyteus-app create` copies one folder, `templates/basic`, into a new project and replaces three placeholders. `pack` type-checks with the project's own `tsc -b`, then `package-assembler.ts` builds `ui/` (one esbuild call over the page entry, other files copied), `backend/` (esbuild), copies agents and validates. `dev` repeats that on each change and runs `tsc -b --watch` beside it. AutoByteus and the standalone host read only the finished package; nothing after `ui/` exists depends on how the page was built.

`dev --host studio` packs, then asks a node over HTTP to import and reload the folder. Every node has refused that with 401 since each request needs a credential (NA-1). The same node already has a second door: its local control socket, which only the account it runs under can open, answers the access-code and VPN commands (`autobyteus-server-ts/src/node-access/services/local-control-socket.ts`; NA-5). Installing a folder is one call, `ApplicationPackageCommandService.importApplicationPackage`, and reloading another, `reloadApplicationPackage`.

The structure is healthy. Three facts shape the design: the page build is one function with no choice in it; "find a tool of the project and run it" exists inside the type check only; the local control socket answers requests within 5 s and reads at most 512 bytes, which an install may exceed. Besides the devkit, five places read `templates/basic` (release script, `verify-packed`, module-cycles, the server's boundary test, devkit tests), and each treats a template as a complete project.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: three packages change behavior (the devkit: about 18 source files; the server: the local request and its service; the web app: one page and its store), one small package and one shared contract file are added, two template folders, three repository scripts and their tests, and seven documents. The template files themselves are content.
- Architectural risk: `High`
- Risk rationale: a new request on the node's local control socket, which belongs to the access model; a new contract between the separately released devkit and AutoByteus (`DESIGN.md` rule 9); the devkit's public config type and commands change. No persisted-data change.
- Escalation trigger: a change of the application package or its manifest turns out to be needed; the local request would need a credential or a wider right than "install or reload this folder"; Vite cannot run as a child process in a supported setup.

## Architecture Investigation Evidence

| Source / Probe | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- |
| Notes P-2 | In-process Vite sets `NODE_ENV=production` in the devkit's process, which then starts the host; as a child it costs 0.3 to 0.8 s | Child process | None |
| Notes P-3 | Both templates with vitest 5.1.2 on npm 10 and pnpm 10, 11, 12 | Versions | None |
| Notes P-4, Architecture Investigation Findings | `vue-tsc` takes the same arguments as `tsc`; packages resolve upward from a project | The checker is chosen by what `package.json` names | None |
| Notes P-6 | Vite's `--base ./` output runs in the opaque-origin page | Page build arguments | None |
| Notes P-10, P-12 | What the repository's checks accept | Change inventory | None |
| Notes P-13 | A tool starts without an install on npm 10 and pnpm 10, 11, 12 | The create package | `npm create` with the real package: AC-021 |
| `local-control-socket.ts:36-38,64-135`; `application-package-command-service.ts:52-101,282-306`; `application-platform-lifecycle.ts:148-165`; `build-studio-server.ts:347-360`; `application-import-path.ts` | The socket, its limits, the install and reload calls, readiness of the application side, the order of composition; a folder is linked where it is, so a rebuild plus reload shows the new build | The local request | The request end to end was not prototyped; each half runs today. AC-003, AC-017 |
| `DESIGN.md` rule 9 (third exception); `RELEASE.md` (minimum AutoByteus version follows the SDK contracts' sources) | The devkit and AutoByteus are released apart; a change in the contracts package raises the devkit's minimum by itself | The request's shape lives in `application-sdk-contracts` | None |
| `src/paths/application-project-paths.ts`, search of all readers | The two page entry paths are used only by `frontend-builder.ts` | They move into the esbuild builder | None |

## Intended Change

`npm create @autobyteus/app@latest my-app` asks for React or Vue and a name, writes the project, installs its packages and, if wanted, puts the application into AutoByteus. A project may say that its own Vite builds its page, and the type check uses `vue-tsc` where the project has it. `autobyteus-app install` builds the project and has the AutoByteus on this computer install or reload it, over the node's local control socket; `dev --host studio` uses the same way. The Applications page reads its list again when its window gets the focus. Each template is a complete small Brief Studio with an agent.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-004 to UC-008, UC-010, UC-012 to UC-015, UC-017, UC-018. The create package; The devkit's `create`, `install`, config, page build, type check, watch and Studio mode; the templates; the node's local control socket, a folder install-or-reload with its outcome in the package service, and a reload that brings a corrected application back; the SDK contracts (one new file); the Applications page's reading of its list; the release scripts, the release workflow and the licensing check; guide, READMEs, `TESTING.md`, `RELEASE.md`, `GLOSSARY.md`, `DESIGN.md` rule 9, the node access model and the applications module document.
- Derived consumers of the changed structures:
  - resolved config `frontend`: `application-project-paths.ts` (loses the two entry paths), `frontend-builder.ts` (chooses), `application-project-watch.ts` (watches the Vite config). No other reader.
  - template folders: release script, `verify-packed`, module-cycles, server boundary test, devkit tests; the licensing check and the test catalog already cover any folder there.
  - the socket's path: the server's `local-control-socket.ts` and `computers/computer-pairing.ts:11` use the contract's constant. Copies that stay, because these files cannot import it: the Docker launcher's `scripts/public/docker/autobyteus-docker.d/bash/commands.sh:162` and `…/powershell/Commands.ps1:111`, and their tests `scripts/tests/test_public_docker_launcher_shared_workspace.py:1551` and `scripts/tests/windows/docker.ps1:110`.
  - the result of a package reload: the GraphQL reload (the page) and the new request; both get the recovery (DEC-013).
  - local control socket requests: the node-access CLI, the Docker launcher and its VPN command keep theirs unchanged.
- Deliberately left alone: the validators and the package format; the backend build; `dev`'s rebuild-and-restart (DEC-006); the Applications page otherwise, and its install dialog; `release` and the public list; `applications/*` (their `dev:studio` scripts work again without a change) and `tests/fixtures/starter-0.2.0`; the GraphQL package operations (the page uses them).
- Follow-ups: FU-002 to FU-006. FU-001 is part of this ticket since SR-003.

## Terminology

- **Application template:** a complete application project in `autobyteus-application-devkit/templates/<name>/` that `create` copies. Added to `GLOSSARY.md` (Applications). What `create` writes is the developer's **project**. Texts this ticket touches stop saying "starter" for it: the glossary's Starter is the program in a Docker image.
- **Page builder:** what turns `src/frontend` into the package's `ui/`: `esbuild` or `vite`.
- **Local install request:** the devkit's request to the node on the same computer to install or reload one application folder, over the local control socket.
- **Create package:** `@autobyteus/create-app`, the package `npm create @autobyteus/app` runs. It only starts the devkit's `create`.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-002 | New | `cli.ts` → `commands/create.ts` → `template-materializer.ts` (one folder) → declarations writer | `npm create` → create package → `commands/create.ts` → questions → materializer (the chosen template) → declarations writer → package install → the project's `install:app` (UC-014) | DS-001, DS-007 |
| UC-004 | Changed | Needs `--id`, `--name`; writes `basic` | `create --template …` → materializer → declarations writer; or the refusal, before anything is written | DS-001 |
| UC-005 | Changed | `commands/typecheck.ts`, `pack.ts`, `release.ts` → `runProjectTypeCheck` → `tsc -b` | The same; `tsc` or `vue-tsc` | DS-002 |
| UC-006 | Changed | `pack.ts` → `packApplicationProject` → `buildFrontendAssets` (esbuild) → backend → validate | The same; `buildFrontendAssets` uses the project's page builder | DS-002 |
| UC-007 | Changed | watcher → atomic pack → host restart; `tsc -b --watch` beside | The same, plus the Vite config as a watched input | DS-003, DS-004 |
| UC-008 | New | Page → backend → agent | Unchanged path in AutoByteus; new content of the templates | DS-005 |
| UC-014 | New | None | `install` → type check → atomic pack → local install request → node installs or reloads | DS-007 |
| UC-015 | Changed | `studio-development-session.ts` → HTTP client → 401 | The same session → local install request | DS-003, DS-007 |
| UC-017 | Changed | `pages/applications/index.vue` mounts → `applicationsPageStore.open()`; **Refresh** → `refresh()` | Window `focus` → `applicationsPageStore.readInstalled()` | DS-008 |
| UC-018 | Changed | Applications page → `reloadApplicationPackage` → `runPackageTransition` → the application stays blocked | The same path, which now recovers a corrected application; UC-014 and UC-015 also get the outcome back | DS-007 |
| UC-009, UC-011, UC-016 | Passing through | Applications page; projects without the new field; access code and VPN start | Unchanged | DS-002, DS-003, DS-007 |
| UC-010 | New | `dev` → host refuses the slot with its reason | Unchanged path; README text | DS-003 |
| UC-012 | Changed | `application-sdk-release.mjs` and `verify-packed-packages.mjs` over one template | The same over every folder in `templates/` | DS-006 |
| UC-013 | Changed | Guide, README | Rewritten sections | N/A (documents) |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `evidence/design-prototype/react/`, `vue/` | Tested projects with a task-list sample | REQ-001, REQ-003 | Starting point for the templates' structure, versions, page, chat and styles; the sample itself becomes the small Brief Studio | Evidence |
| `evidence/design-prototype/devkit-src.patch`, `vite-frontend-builder.ts` | Prototype of the devkit change | REQ-004, REQ-005 | Shows the Vite call; this spec replaces its structure (`common` folder, checker by resolvability, choice inside the assembler, `basic`) | Evidence, superseded where different |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, two small ones
- Structural triggers:
  - *Third use of the same mechanism:* `project-type-check.ts` and `project-type-check-watch.ts` each start a tool with `process.execPath`; Vite would be the third. Response: one owner, `project-tools/project-tool.ts`.
  - *A second variant behind one call:* the page build gains a second kind. Response: a union in the config and one place that chooses, `frontend-builder.ts`; the variants live in their own files.
  - *Two ways to the same node operation:* the HTTP client of `dev --host studio` and the new request would both install a folder. Response: one, the request; the client is removed.
  - *File size:* `build-studio-server.ts` has 505 lines; the change moves one statement and adds none (below). `tests/application-devkit.test.mjs` (878 lines) gets no new tests and loses the HTTP client's. All other touched source files stay under 350 lines.
- Deliberate deviations: **Principle 14 (shared structures)**: the sample application's backend, agent, migration, styles and base configs exist twice, once per template. Every reader treats a template as a complete project, a maintainer can open and type-check it as one, and a developer reading the repository sees what they will get. A merge step at `create` would need every reader to know it. The copies cannot drift: a test compares them byte by byte (AC-014).
- Root cause classification: `No Design Issue Found` for the feature; `File Placement Or Responsibility Drift` (minor) for the tool and the page build
- Refactor needed now: `Yes`, limited to those two and the removal of the HTTP client
- Evidence: notes, Source Log
- Design response and rationale: both extractions are needed for the feature itself; nothing else is restructured
- Intentional deferrals: none

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. Three contracts: the devkit config (written by the developer, read by the devkit); the commands; the local install request (devkit to node), which `application-sdk-contracts` owns and the node access model (NA-5) documents.
- Shown to the user: the commands and the way the install reaches AutoByteus, in the messages of 2027-01-01.

**1. `autobyteus-app.config.ts`, field `frontend`**

```ts
/** The devkit's own build of a page without a framework plugin (the default). */
export type ApplicationDevkitEsbuildFrontendConfig = {
  builder?: 'esbuild' | null;
  entryPoint?: string | null;   // default 'app.ts'
  entryHtml?: string | null;    // default 'index.html'
};
/** The project's own Vite, with the project's `vite.config.ts` and plugins. */
export type ApplicationDevkitViteFrontendConfig = {
  builder: 'vite';
  entryPoint?: never;           // the page starts at index.html in source.frontendDir
  entryHtml?: never;
};
export type ApplicationDevkitFrontendConfig =
  ApplicationDevkitEsbuildFrontendConfig | ApplicationDevkitViteFrontendConfig;

// resolved
frontend: { builder: 'esbuild'; entryPoint: string; entryHtml: string } | { builder: 'vite' };
```

| Record / Message | Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Devkit config | Developer's project → devkit | `frontend.builder` | Who builds the page; left out: `esbuild` | Developer (the template sets it) | `application-devkit-config.ts` |
| Devkit config | As above | `frontend.entryPoint`, `entryHtml` | Inputs of the esbuild builder only | Developer | As above |
| `create` command | Terminal → devkit | `<dir>`; `--template <react\|vue>`, `--name`, `--id`, `--package-name`, `--force` | Where; which template. With `--template` nothing is asked. Name and id left out: from the folder name | Developer, or the create package, which passes its arguments on | `commands/create.ts` |
| `create` command | Package manager → devkit | Environment variable `npm_config_user_agent` | Which package manager started it: begins with `pnpm/` → pnpm, anything else → npm | npm, pnpm | `create/project-package-install.ts` |
| `install` command | Terminal → devkit | `--project-root`, `--autobyteus-data <folder>` | The project; the data folder of the AutoByteus to install into, left out: `~/.autobyteus/server-data`, the desktop app's | Developer | `commands/install.ts` |
| `dev --host studio` | Terminal → devkit | `--autobyteus-data`; `--studio-url` is gone | As above | Developer | `commands/dev.ts` |
| Local install request | Devkit → node, local control socket | `folder` | Absolute path of a built application package folder | Devkit | `local-control-socket.ts`, then the install answer |
| Local install answer | Node → devkit | `state`, `problem`; or `error`, `message` | What was done and whether the application can be used; or why nothing was done | Node | Devkit |
| Project `package.json` | Project → devkit | `dependencies` / `devDependencies` naming `vue-tsc` | The project's types are checked with `vue-tsc` | Developer | `project-type-check.ts` |

**2. Local install request** (`application-sdk-contracts/src/local-application-install.ts`): one line in, one JSON line out, as the socket's other requests

```ts
/** The node's local control socket, relative to its data folder. */
export const NODE_LOCAL_CONTROL_SOCKET = 'node-access/local-control.sock';
export const LOCAL_APPLICATION_INSTALL_REQUEST = 'application-install';
export type LocalApplicationInstallRequest = { folder: string };
export type LocalApplicationInstallAnswer =
  | { state: 'installed' | 'reloaded'; problem: string | null } // problem: why AutoByteus cannot use this build
  | { error: 'STARTING' }                    // the application side has not started yet: ask again
  | { error: 'REFUSED'; message: string };   // nothing was installed or reloaded; the node's own reason
```

```text
→ application-install {"folder":"/Users/me/my-app/dist/importable-package"}
← {"state":"installed","problem":null}
← {"state":"reloaded","problem":null}
← {"state":"reloaded","problem":"Application setup is required: … tool 'read_breif' is not registered"}
← {"error":"STARTING"}
← {"error":"REFUSED","message":"This folder is not an application package: it has no 'applications' folder."}
← {"error":"UNKNOWN_REQUEST"}        an AutoByteus older than this request
```

The node decides between install and reload: it reloads when this folder is installed already. The answer comes when the work is done. What each result says:

| What happened in the node | Answer |
| --- | --- |
| First install, usable | `installed`, no problem |
| First install, a package the import's validation refuses | `REFUSED` with its reason; nothing is installed |
| First install, taken but blocked by a definition error | `installed` with the problem |
| Reload, usable, also after a correction | `reloaded`, no problem |
| Reload, the package is invalid or blocked | `reloaded` with the problem |
| The import or reload itself fails (busy, a running application that does not stop, a failed change) | `REFUSED`; for an `AggregateError` the reason is its first error, not "transition and rollback failed" |
| Not ready | `STARTING`; held or failed: `REFUSED` with the lifecycle's reason |

The request is the third exception of `DESIGN.md` rule 9 (what the devkit relies on in an AutoByteus of another version) and grows only by optional fields.

**3. Refusals** (exit 1, one line, nothing written or installed)

| Case | Text |
| --- | --- |
| `create` without `--template`, no terminal | `create needs --template react or --template vue (the framework of the page) when it cannot ask.` |
| No id from the folder name | `The folder name <name> gives no application id. Add --id <id> (letters, digits, - and _).` |
| `create`: folder not empty | Today's text, before any question |
| `create`: packages not installed | The package manager's own error, then `The project is in <dir>, but its packages are not installed. Run: cd <dir> && npm install` (with pnpm: `pnpm install`) |
| Unknown template | `There is no application template 'svelte'. Choose react or vue.` |
| Unknown builder | `frontend.builder must be 'esbuild' or 'vite', not 'webpack'.` |
| `vite` with an entry field | `frontend.entryPoint and frontend.entryHtml belong to the esbuild builder. With frontend.builder 'vite' the page starts at index.html in source.frontendDir.` |
| No Vite config file | `frontend.builder is 'vite', but <project> has no vite.config.ts (or .mts, .js, .mjs).` |
| A tool is missing | `Vite is not installed in <project>: add it with "npm install --save-dev vite" (or pnpm add -D vite).` The same sentence for TypeScript (today's text) and `vue-tsc` |
| The page does not build | Vite's own error, then `The page build failed (Vite).` |
| `install`: no socket, or nobody answers on it | `AutoByteus is not running on this computer. Start it, then run this again.` |
| `install`: `UNKNOWN_REQUEST` | `This AutoByteus cannot install from the terminal yet. Update AutoByteus, or install <folder> on its Applications page (Install from file or folder).` |
| `install`: the connection ends without an answer, or nothing comes for 2 minutes | `AutoByteus did not answer. Look at its Applications page, then run this again.` |
| `install`: `REFUSED` | `AutoByteus did not install the application: <message>` |
| `install`: a problem | `AutoByteus has the new build of "My App" but cannot use it: <problem>` and `Correct it, then run this again. The application's data is kept.` Exit 1 |
| `install`: `STARTING` | `AutoByteus is still starting. Run this again in a moment.` |
| `install` on Windows | `On Windows, AutoByteus runs in its own Linux and cannot be reached from here. Run "autobyteus-app release" and install the file on the Applications page.` |
| `dev --studio-url` | `--studio-url is gone: dev --host studio uses the AutoByteus on this computer.` |

- Identities: a template is identified by its folder name.
- Id from the folder name: lower case, every run of other characters becomes `-`, `-` at the ends removed. Name: the same words, each with a capital ("my-app" → "My App").
- Invariants: a template named in the list has a folder and the reverse (test); the two entry fields exist only with esbuild (types and the refusal).
- Examples: both templates: `frontend: { builder: 'vite' }`. Every existing project: field left out.
- The request carries no credential and returns none. Opening the socket is the permission, as for the access code, which gives more.

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001, UC-002 | `create` with questions | `<dir>`, answers, `npm_config_user_agent` | Project, `node_modules`, package record by DS-007 | Yes |
| UC-004 | `create` without questions, refusal | `--template`, folder name; missing or unknown name | Project; nothing | Yes |
| UC-005 | Choose the checker | `package.json` | — | Yes (first draft used "is it installed"; changed, see notes) |
| UC-006, UC-007 | Choose the page builder | `frontend.builder` | `ui/` | Yes |
| UC-014 | First install, install again, each refusal | Folder, package records of the node | Package record (by the existing service) | Yes: no package ID is needed, because the node derives it from the folder |
| UC-018 | Broken build installed; corrected; installed again or reloaded on the page | Folder; the catalog's diagnostics and applications of the package; availability record of an application the catalog lists | Package record, availability | Yes: the reason of an invalid application is in the catalog's diagnostic, that of a blocked one in its availability record |
| UC-015 | Start, each change | As UC-014 | As UC-014 | Yes |
| UC-016 | `access-code`, `vpn-start` | — | — | Yes: unchanged requests |
| UC-011 | Existing config without `builder`, with or without the entry fields | Defaults | — | Yes: same values as before |

- Checks run: the prototype ran the `builder` field in both templates (P-1 to P-6).
- Changes the validation caused: the checker choice; the answer's `problem` and `STARTING` (design review, AR-001, AR-003); the answer no longer names the application, because the devkit knows its name from `application.json`.

## Persisted Data / State Transition Decision

`Not Affected`: no stored AutoByteus data or package format changes; an install writes the same package record as the Applications page. A template's `001_create_briefs.sql` creates a new application's own database.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-002, UC-004 | - | `npm create` or the `create` command | Project folder, packages installed; then DS-007 when wanted | `commands/create.ts` | The first thing a developer does |
| DS-002 | Primary End-to-End | UC-005, UC-006, UC-011 | - | `typecheck`, `pack` or `release` command | Validated package | `package-assembler.ts` | Carries both page builders |
| DS-003 | Primary End-to-End | UC-007, UC-010, UC-011, UC-015 | - | `dev` command | Page in the host | `development/` session | Iterating |
| DS-004 | Bounded Local | UC-007, UC-015 | DS-003 at the project watcher | File change | New package | `application-project-watch.ts` | Gains one input |
| DS-005 | Primary End-to-End | UC-008 | - | Topic typed in the page | Brief shown, changed, approved | The template's backend | What the developer learns |
| DS-006 | Primary End-to-End | UC-012 | - | Release script | Every template checked | `scripts/application-sdk/` | No template is published unchecked |
| DS-007 | Primary End-to-End | UC-014, UC-015, UC-016 | - | `install` command (or the `dev` session) | Application installed or reloaded in the node | Node: `ApplicationPackageCommandService` | The user's goal |
| DS-008 | Primary End-to-End | UC-017 | - | AutoByteus window gets the focus | The list on the page | `applicationsPageStore` | The application is there when the developer arrives |

**Area:** `autobyteus-create-app/`; `autobyteus-web/{pages/applications/index.vue,stores/applicationsPageStore.ts}`; `autobyteus-application-devkit/src/{cli.ts,commands,create,config,paths,package,type-check,template,development,project-tools,local-autobyteus}`, `templates/*`, `tests/`; `autobyteus-application-sdk-contracts/src/local-application-install.ts`; `autobyteus-server-ts/src/{node-access/services/local-control-socket.ts,application-packages/services,compositions}`; `scripts/application-sdk/`, `scripts/module-cycles/source-index.mjs`; the server's boundary test; the documents.

## Primary Execution Spine(s)

- DS-001: `npm create → create package → runCreateCommand → (no --template, terminal) askCreateQuestions → materializeApplicationTemplate → writeApplicationDeclarations → installProjectPackages → (yes) the project's script install:app = DS-007 → next steps printed`; with `--template`: `cli.ts or create package → runCreateCommand → readApplicationTemplateName → materializeApplicationTemplate → writeApplicationDeclarations → next steps printed`
- DS-002: `cli.ts → runPackCommand → runProjectTypeCheck (project tool: tsc | vue-tsc) → packApplicationProject → buildFrontendAssets → (esbuild builder | Vite builder → project tool: vite) → buildBackendBundle → validate → next step printed`
- DS-003: `cli.ts → runDevCommand → standalone session → atomic pack (DS-002 from packApplicationProject) → host → browser`, or `→ Studio session → atomic pack → DS-007 from the request`
- DS-005: `TopicForm → backend command startBrief → agentExecution.startAgent(initialInput) → brief row with its conversation → agent → write_brief tool → brief store → notification briefs.changed → page → query`; afterwards `chat panel → agent → read_brief, write_brief → …` and `Approve → command approveBrief → …`
- DS-006: `application-sdk:version → every templates/*/package.json`; `verify-packed → per package manager: install the packed devkit once → per template: create → install → typecheck → test → type error refused → build → validate → release`
- DS-007: `cli.ts → runInstallCommand → runProjectTypeCheck → packApplicationProjectAtomically → installInLocalAutoByteus → (socket) LocalControlSocket → LocalApplicationInstall → ApplicationPackageCommandService.installOrReloadFolder → import or reload transition → answer → outcome printed`
- DS-008: `window focus → pages/applications/index.vue → applicationsPageStore.readInstalled → applicationStore.fetchApplications(true), applicationPackagesStore.fetchApplicationPackages → cards`

## Return Or Event Spine(s)

The application's own notification (`briefs.changed`, DS-005 at the brief store's callers) is the existing `publishNotification` → `notifications.subscribe` path of the SDK. An install sends no event to an open Applications page: the page reads the list again when its window gets the focus (DS-008).

## Bounded Local / Internal Spines

DS-004 at `watchApplicationProject`: `change → onChange (atomic pack) → refresh the watched paths`. The watched paths come from the config, so switching `frontend.builder` during `dev` adds or drops the Vite config files at the next refresh, as a changed `frontendDir` does today.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The command checks the folder and its options first. With `--template` it writes the project and ends. Without it, in a terminal, it asks the three questions; nothing is written until the last answer. Then it copies the template, renames `gitignore`, replaces the placeholders, writes the declarations and installs the packages with the package manager that started it. For AutoByteus it runs the project's own `install:app`, so the first install and every later one are the same thing. Whatever fails after the project exists leaves it in place, with the cause and the command to repeat. | create command, questions, materializer, package install | Create command | Template list |
| DS-002 | The type check runs the project's checker. The assembler then asks for the page; the frontend builder clears `ui/` and calls the builder the config names. The Vite builder finds the config file, runs the project's Vite into `ui/`, and turns a non-zero exit into an error. The rest is unchanged. | type check, assembler, frontend builder | Assembler | Project tool |
| DS-003/004 | As today; a failed page build keeps the previous package, because the atomic pack only swaps a finished one. In Studio mode nothing is then sent to the node. | session, watcher | Session | Type check watch |
| DS-005 | `startBrief` starts the agent with the topic as its first message and stores the brief with that conversation, so the chat can open at once. The agent's tools find their brief by the conversation they are called from, so an agent can change only its own brief. Writing and approving publish one notification; the page reads again. Deleting a brief deletes its conversation. | page, backend, agent | The template's backend | Chat panel |
| DS-006 | The script finds the templates by folder, so a new one is checked without a change. The project is created through the packed create package, with `--template`. | release script, verify script | Scripts | — |
| DS-007 | The command stops at a type error or a failed build, before anything is sent. The finished folder replaces the old one in one step, then the request names it. The node reads one line, and because installing can take longer than the socket's 5 s rule, that rule ends once the request is read. The socket opens early in the node's start, so the install first asks the lifecycle whether the application side is ready and answers `STARTING` when it is not. After the import or reload the package service reads what became of the package's application, because a reload also succeeds for a package the node cannot use: first the catalog's diagnostic (an invalid application), then the availability record (a blocked one). A reload takes a corrected application back into service. When the node closes, it ends open connections and does not wait for an install. The package service derives the package from the folder: unknown, it imports it; known, it reloads it, which stops a running application as the page's Reload does. One answer comes back and the devkit says in words what happened. | install command, local control socket, package service | Package service | Local client, request reading |
| DS-008 | The page listens to the window's focus while it is mounted. The store reads the installed applications and, for an owner, the packages; never the public list. When a read fails and applications are listed, the page shows the message above them and keeps them; only an empty page shows the message alone. This holds for Refresh too. A read that is still running is not started a second time. | page, store | Page store | — |

## Spine Actors / Main-Line Nodes

Create package, create and install commands, create questions, package install, template materializer, project type check, package assembler, frontend builder, esbuild and Vite builders, project watcher, local control socket, application package command service.

## Ownership Map

```text
autobyteus-create-app: src/index.ts (planned)
- Decides: nothing; calls the devkit's runCreateCommand with its arguments and prints a refusal as the devkit's CLI does
- Used by: npm create, pnpm create

commands/create.ts (existing, modified)
- Decides: the order: folder check (the materializer's rule), asking or not, writing, packages, AutoByteus, the closing text. Name and id from the folder
- Used by: cli.ts, the create package
- Does not own: how a question looks, how a package manager is called, how AutoByteus is reached

create/create-questions.ts (planned)
- Decides: the three questions, their order and suggestions; Ctrl-C means "nothing was written"
- Returns: { template, name, installInAutoByteus }; on Windows the third is not asked

create/project-package-install.ts (planned)
- Decides: npm or pnpm; runs its `install` and a script of the project in the project folder with inherited output. On Windows, where npm and pnpm are `.cmd` files, it starts one fixed command line through the shell; elsewhere the program with its arguments. The words of that line are fixed, never input
- Does not own: what the script does

web: stores/applicationsPageStore.ts (existing, modified)
- Decides: what the page reads and when. After: also readInstalled, which refresh uses too

template/application-templates.ts (planned)
- Decides: which templates exist, their one-line descriptions, whether a name is one of them
- Holds or writes: APPLICATION_TEMPLATES, the type ApplicationTemplateName
- Creates / Starts / Publishes: none
- Used by: DS-001 (create command, materializer); cli.ts HELP
- Does not own: copying (materializer)

template/template-materializer.ts (existing, modified)
- Decides: Now: file names, which files are text, the package name. After: the same, for the template it is given
- Creates: the project folder
- Decides also, and exports for the create command: whether a folder may take a new project (assertTargetDirectoryReady)
- Used by: DS-001; package API
- Does not own: the list of templates

project-tools/project-tool.ts (planned)
- Decides: how a tool of the project (TypeScript, vue-tsc, Vite) is found and started, and the sentence when it is missing
- Starts: the tool, with this Node, in the project root
- Used by: type check, its watch, the Vite builder
- Does not own: which tool is used, its arguments, what its result means

type-check/project-type-check.ts (existing, modified)
- Decides: Now: whether a project is checked, finding tsc. After: whether it is checked, and which checker (vue-tsc when package.json names it, else TypeScript)
- Used by: DS-002 and the watch

type-check/project-type-check-watch.ts (existing, modified)
- Decides: how the checker's output is shown beside dev; unchanged otherwise

package/frontend-builder.ts (existing, modified)
- Decides: Now: the esbuild build. After: which page builder runs; clears ui/ for it
- Used by: package-assembler.ts

package/esbuild-frontend-builder.ts (planned; code moved)
- Decides: the esbuild call, copied files, its entry point and entry HTML
package/vite-frontend-builder.ts (planned)
- Decides: Vite's arguments and which files are a Vite config
- Used by: frontend-builder.ts; application-project-watch.ts (config file names)

config/application-devkit-config.ts (existing, modified)
- Decides: defaults and refusals of the config; After: also frontend.builder

local-autobyteus/local-application-install.ts (planned)
- Decides: where this computer's AutoByteus keeps its data by default, how long to wait (2 minutes), the sentence for each outcome
- Used by: commands/install.ts, development/studio-development-session.ts
- Does not own: the request's shape (application-sdk-contracts); building the package; whether it is an install or a reload (the node)

development/studio-development-session.ts (existing, modified)
- Decides: pack at the start and after each change. Now: imports and reloads through HTTP. After: sends the local request

application-sdk-contracts: local-application-install.ts (planned)
- Decides: the socket's place in the data folder, the request's name, its fields and its answers

server: node-access/services/local-control-socket.ts (existing, modified)
- Decides: who reaches it (file mode), how requests are read and answered, what closing does to open connections. Now: two requests, 512 bytes, 5 s. After: three, 8 KiB (a path), 5 s for reading the request; closing ends the open connections
- Does not own: what an application folder is, or any word of an install answer

server: application-packages/services/local-application-install.ts (planned)
- Decides: reads the request's value (an absolute folder, nothing else), asks whether the application side is ready, and turns the result or the refusal into the answer
- Used by: the local control socket, as HeadlessVpnStart is for `vpn-start`

server: application-packages/services/application-package-command-service.ts (existing, modified)
- Decides: every lifecycle action of a package. After: also installOrReloadFolder, which chooses between its own import and reload and returns whether the application can be used; its reload takes a corrected application back into service

server: application-orchestration/services/application-catalog-transition-service.ts (existing, modified)
- Decides: how a package change is staged, committed and recovered. After: also which change recovers an application that was blocked before (the mutation says so), and the read packageProblem

server: application-platform/runtime/application-platform-lifecycle.ts (existing, modified)
- Decides: the state of the application side. After: also readiness(), its own states in three words: ready, starting, or unavailable with the reason (held, failed, stopping)

server: computers/computer-pairing.ts (existing, modified)
- Uses the contract's socket path; no other change

development/application-project-watch.ts (existing, modified)
- Decides: which paths rebuild the application; After: also the Vite config with that builder
```

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner | Why It Exists | Must Not Own |
| --- | --- | --- | --- |
| `buildFrontendAssets` | The two builders | Chooses the builder and clears `ui/`; the assembler has one call | Build arguments |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why It Exists | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Project tool | DS-002, DS-004 | Type check, Vite builder | Find and start a tool of the project | Three users | Three ways to find and start tools |
| Template list | DS-001 | Create, help | Names | One list for refusal, help and types | The refusal and the help disagree |
| Questions | DS-001 | Create command | Asks and returns answers | The command is tested with given answers | The order of work hides among prompts |
| Package install | DS-001 | Create command | npm or pnpm, run in the project | One place knows the package managers | — |
| Local client | DS-007 | Install command, Studio session | Talks to the socket, says the outcome | Two users | Two sets of sentences |
| Reading the request | DS-007 | Package service | Value → call → answer | The socket stays free of applications, the service free of the socket | Installing rules inside access code |
| Next-step texts | DS-001, DS-002, DS-007 | The developer | Printed by the commands | REQ-007 | In the assembler they would also appear in `dev` and `release` |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder(s) | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Find and start a tool of the project | `createRequire`, `process.execPath`, `spawn(` | devkit `src` | `type-check/project-type-check.ts:18-27,40`, `-watch.ts:31`; `engine/` starts AutoByteus's engine, not a project tool | Create New from the existing code | The page build cannot depend on the type check |
| Ask in the terminal | `readline`, `isTTY`, `prompt` | devkit `src` | The hidden line editor of `config` (secrets only, one line) | Create New with `@clack/prompts` | A choice list with arrow keys; the editor hides its input |
| Run npm or pnpm | `npm_config_user_agent`, `spawn(` | devkit `src` | None; `project-tool.ts` starts a tool with this Node, not a package manager | Create New | Other program, other lookup |
| Read the installed applications again | `fetchApplications(true)` | `autobyteus-web/stores` | `applicationsPageStore.refresh()` | Extend: its first part becomes `readInstalled` | — |
| Config file candidates | `resolveApplicationDevkitConfigCandidatePaths` | devkit `src/config` | That function, for the devkit's own config | Same shape, new function in the Vite builder | Other file |
| Template list | `templates/basic`, `TEMPLATE` | devkit, `scripts/`, server tests | Path constants only | Create New in the devkit; scripts read folders | — |
| Install a folder into a running node | `importApplicationPackage`, `reloadApplicationPackage`, `StudioApplicationClient` | devkit, server, web | `application-package-command-service.ts:52,74`; devkit `studio-application-client.ts` (HTTP, refused) | Extend the service; remove the client | — |
| A way to a node on this computer without a credential | `local-control`, `access-code` | server, launcher scripts | `local-control-socket.ts` | Extend | — |
| Turning a socket request into a service call | `HeadlessVpnStart` | `private-network/` | Same shape for the VPN | Create New beside the package service | Other subject |
| Chat with an agent in the page | `mountAgentChat` | frontend SDK | `agent-chat` | Reuse | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| What `create` copies | Application template | Yes | After this change: glossary, CLI, guide | "Starter" | Replaced in the texts this ticket touches, and in `scripts/application-sdk/` where code is edited |
| The command that installs | `install`; script `install:app` | Yes | The page says "Install" | `install` as a script name runs on every `npm install` | The script is `install:app`, never `install` |
| The create package | `@autobyteus/create-app` | Yes | npm turns `@autobyteus/app` into this name | A second "create" logic | It contains no logic |
| Who builds the page | `frontend.builder` | Yes | `frontend` is the config's word for the page | None | — |
| The sample | Brief Studio's idea: briefs, an agent "Brief Writer" | Yes | `brief` in table, tools, queries and page | Confusion with the repository's Brief Studio | The project carries the developer's own name; the README points to the full Brief Studio |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Finding and starting a project tool | `project-type-check.ts:18`, `-watch.ts:31`, planned Vite builder | One owner | `project-tools/project-tool.ts` | Both type-check files use it |
| 1 | Clearing `ui/` | esbuild builder, Vite's `--emptyOutDir` | One owner | `frontend-builder.ts` clears and creates it; `--emptyOutDir` stays in the call only because Vite otherwise warns about an output folder outside its root | As stated |
| 1 | The page's entry names | `application-project-paths.ts:132-137`, esbuild builder | One owner | The esbuild builder; they mean nothing with Vite | Two fields leave `ResolvedApplicationProjectPaths`. Their "stay inside the frontend folder" check moves with them |
| 1 | The list of templates | `application-templates.ts`, folders read by the scripts, module-cycles' reviewed list | Separate owners | The devkit's list is its public choice. The scripts check whatever would be packed. The module-cycles list is a reviewed rule by that tool's design. A test makes the first two equal; module-cycles stops on an unknown folder by itself | Test |
| 1 | The sample application's files | Two templates | Separate copies by decision | Task Design Health Assessment | Test AC-014 |
| 1 | Installing a folder from the devkit | HTTP client, local request | One owner | The local request | The client and its test are removed |
| 1 | The first install into AutoByteus | `create`, `install` | One owner | `commands/install.ts`; `create` runs the project's `install:app` | `create` never talks to AutoByteus |
| 1 | Reading the installed applications | `applicationsPageStore.refresh`, new focus read | One owner | `readInstalled` | `refresh` calls it and adds the public list |
| 1 | "Is this folder installed already" | devkit (today `findPackageId`), package service | One owner | The package service: it derives the ID from the folder | The devkit no longer asks |
| 1 | The socket's path and the request's shape | server `local-control-socket.ts:50` and `computers/computer-pairing.ts:11`, devkit | One owner | `application-sdk-contracts`; all three import the constant. The Docker launcher's bash and PowerShell scripts and their tests keep a copy: they cannot import it | `computer-pairing.ts` changes |
| 1 | May this folder take a new project | `template-materializer.ts:53`, planned `commands/create.ts` | One owner | The materializer, which needs it as exported API | It exports the rule; the command calls it before the questions |
| 1 | Is the application side ready | `awaitReady` and the startup gate's `awaitReady`, the new request | One owner | The lifecycle, which knows all its states | `readiness()` there |
| 1 | Can the package's application be used | availability service, the new request | One owner per fact | Invalid: the catalog's diagnostic, the only place that surely holds the reason (the recovery replaces it in the availability record). Blocked: the availability record. The transition service, which holds both services, reads them for a package | `packageProblem` |
| 2 | Which files are a Vite config | Vite builder, watcher | One owner | Vite builder exports the candidate paths | Watcher imports them |
| 2 | "Is the page type-checked with Vue support" | `project-type-check.ts`, its watch | One owner | `project-type-check.ts` | Watch calls it |
| 3 | — | — | Nothing new | — | — |

## Ownership Boundaries

The assembler sees one page build and never Vite or esbuild. The builders know the project only through `ResolvedApplicationProjectPaths` and their own resolved config. The devkit has no dependency on Vite, React or Vue: the project brings them. On the node, the socket is the permission and the package service the authority: nothing between them decides what may be installed beyond "an absolute folder".

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `buildFrontendAssets` | The two builders | `package-assembler.ts` | The assembler importing a builder or reading `frontend.builder` | Extend its input |
| `project-tool.ts` | `createRequire`, the tool's `bin`, `spawn` | Type check, watch, Vite builder | A second `createRequire` on a project | Extend the tool table |
| `installInLocalAutoByteus` | The socket, the waiting, the sentences | `install.ts`, Studio session | A second connection to a node from the devkit | Extend its answer |
| `ApplicationPackageCommandService` | Registry, transition, installer | `LocalApplicationInstall`, GraphQL | The socket calling the registry or the transition | Add a method there |
| `readApplicationTemplateName` | The template list | `create.ts` | Building a path from an unchecked name | — |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `commands/create.ts`, `cli.ts` (help) | `template/application-templates.ts` | DS-001 | Allowed |
| `template/template-materializer.ts` | `template/application-templates.ts` | DS-001 | Allowed |
| `package/package-assembler.ts` | `package/frontend-builder.ts` | DS-002 | Allowed |
| `package/frontend-builder.ts` | the two builders | DS-002 | Allowed |
| `package/vite-frontend-builder.ts` | `project-tools/project-tool.ts` | DS-002 | Allowed |
| `type-check/*` | `project-tools/project-tool.ts` | DS-002, DS-004 | Allowed |
| `development/application-project-watch.ts` | `package/vite-frontend-builder.ts` (config candidates) | DS-004 | Allowed (`development` already imports `package`) |
| `commands/install.ts` | `type-check/`, `development/atomic-application-pack.ts`, `local-autobyteus/` | DS-007 | Allowed |
| `commands/create.ts` | `create/`, `template/`, `type-check/` (declarations writer) | DS-001 | Allowed |
| `create/*` | `local-autobyteus/`, `template/template-materializer.ts` | — | Forbidden |
| create package | `@autobyteus/application-devkit` (its exported `runCreateCommand`) | DS-001 | Allowed; any other import is forbidden |
| `development/studio-development-session.ts` | `local-autobyteus/` | DS-003 | Allowed |
| `local-autobyteus/` | `application-sdk-contracts`, `node:net` | DS-007 | Allowed |
| `local-autobyteus/` | `engine/`, `package/`, `development/` | — | Forbidden |
| server `node-access/` | `application-sdk-contracts` | The socket's path and request name | Allowed |
| server `node-access/` | `application-packages/` | — | Forbidden: the socket takes an interface, as for the VPN |
| server `application-packages/services/local-application-install.ts` | the command service, `application-sdk-contracts` | DS-007 | Allowed |
| server `application-packages/services/local-application-install.ts` | `application-platform/` | — | Forbidden: it declares the one-method interface `readiness()` and the composition passes the lifecycle. So no edge is added inside the server's cyclic group |
| server `compositions/build-studio-server.ts` | `application-packages/services/local-application-install.ts` | DS-007, creates it | Allowed |
| server `computers/computer-pairing.ts` | `application-sdk-contracts` | The socket's path (computer pairing, unchanged path) | Allowed |
| `commands/install.ts` | `development/application-development-project-state.ts` | DS-007: output folder and application name | Allowed (`dev` uses the same) |
| `commands/create.ts` | `validation/local-application-id.ts` | DS-001: the id from the folder name | Allowed |
| `package/esbuild-frontend-builder.ts` | `paths/application-project-paths.ts` | DS-002: `resolveOptionalChildPath` | Allowed |
| `src/index.ts` | `commands/create.ts` | DS-001: the export for the create package | Allowed |
| `project-tools/` | `package`, `type-check`, `config`, `development` | — | Forbidden |
| `package/` | `type-check/`, `development/` | — | Forbidden |
| devkit `src` | `vite`, `react`, `vue`, `vue-tsc` | — | Forbidden; dev dependencies for tests only |

| Contract | Owner: Path | Files That Import It | Spine And Step |
| --- | --- | --- | --- |
| Local install request and answer | `autobyteus-application-sdk-contracts/src/local-application-install.ts` | devkit `local-autobyteus/local-application-install.ts`; server `local-control-socket.ts`, `local-application-install.ts` | DS-007 |

Collaborators on the node: `startNodeAccess` receives the local application install as an input and passes it to the socket's constructor, as it does for the VPN start. `build-studio-server.ts` calls `startNodeAccess` before it creates the application services; nothing between those two statements uses the node access, so the call moves below them and no later binding is needed. `LocalApplicationInstall` takes the package command service and the application runtime's `lifecycle` (`readiness` only, through its own interface). Process-wide bindings added: none.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `resolveProjectTool(projectRoot, tool: 'tsc' \| 'vue-tsc' \| 'vite'): string` | A tool of the project | The path of its executable script; throws the "not installed" sentence | Tool name from a closed table (package, `bin` name, display name) | Reads the package's `package.json` `bin`, so no inner path is assumed |
| `spawnProjectTool({ projectRoot, toolPath, args, stdio }): ChildProcess` | As above | Starts it with this Node in the project root | — | Used by the watch (pipes) |
| `runProjectTool({ projectRoot, toolPath, args }): Promise<number \| null>` | As above | Starts it with inherited output and waits | — | Type check, Vite |
| `resolveProjectTypeChecker(projectRoot): Promise<string>` | The project's checker | `vue-tsc` when the project's `package.json` names it, else `tsc` | Project root | Replaces `resolveProjectTypeScript` |
| `buildFrontendAssets({ paths, frontend, sourceMaps })` | The page | As above | `frontend`: the resolved union | |
| `installInLocalAutoByteus({ packageRoot, dataFolder }): Promise<{ state: 'installed' \| 'reloaded'; problem: string \| null }>` | The AutoByteus on this computer | Sends the request; throws the sentence of a refusal | Absolute folders | Devkit |
| `LocalControlSocket` request `application-install` | The node | Hands the value to its collaborator and writes the answer | One JSON object | Node |
| `LocalApplicationInstall.install(request: unknown): Promise<LocalApplicationInstallAnswer>` | One request | Checks the value, asks `readiness()`, calls the service, words the refusal | `{ folder }` | Translates; not a forwarder |
| `ApplicationPackageCommandService.installOrReloadFolder(folder): Promise<{ done: 'installed' \| 'reloaded'; problem: string \| null }>` | A linked folder package | Import or reload, then `packageProblem`; a file is refused | Absolute folder; package ID derived from it | |
| `ApplicationCatalogTransitionService.packageProblem(packageId): Promise<string \| null>` | A package's applications | The message of the catalog's diagnostic for this package; without one, the detail of the first listed application that is not `ACTIVE`; `null` when all are | Package ID | Read only, in turn with the transitions |
| `ApplicationPackageCatalogMutation.recoverPreviouslyInactive?: boolean` | One package change | The package reload sets it; import, update and remove do not. A rollback never recovers | — | The option of `reloadAndReenter`, passed on |
| `ApplicationPlatformLifecycle.readiness(): { state: 'ready' } \| { state: 'starting' } \| { state: 'unavailable'; reason: string }` | The application side | Its state now; never waits or throws | — | |
| `packageManagerCommand({ packageManager, args, platform })` | npm or pnpm | Command, arguments and options to start | `args` from a closed set | Pure, so a test covers Windows without Windows |
| `packApplicationProjectAtomically({ …, sourceMaps })` | A package folder | As today; `dev` passes `true`, `install` `false` | | |
| `resolveViteConfigCandidatePaths(projectRoot): string[]` | Vite config files | `vite.config.ts`, `.mts`, `.js`, `.mjs`, in this order; the first that exists is used | Project root | Also watched |
| `readApplicationTemplateName(value: string \| null): ApplicationTemplateName` | Template name | Returns it or throws the refusal | — | |
| `materializeApplicationTemplate({ template, … })` | A new project | As today; `template` is required | `ApplicationTemplateName` | Exported API |
| `runCreateCommand(args): Promise<void>` | Creating a project | As above | Command arguments | New export, for the create package |
| `askCreateQuestions({ suggestedName, askInstall }): Promise<CreateAnswers \| null>` | The answers | `null`: cancelled | — | |
| `installProjectPackages({ projectRoot, packageManager })`, `runProjectScript({ projectRoot, packageManager, script })`: `Promise<boolean>` | The project's packages and scripts | Runs, shows the output, says whether it succeeded | `'npm' \| 'pnpm'` from `readStartingPackageManager(environment)` | |
| `applicationsPageStore.readInstalled()` | Installed applications of the page's node | Reads again; joins a read in progress | — | Web |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| All above | Yes | Yes | Low | None |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `template/` | Template list, creating a project | DS-001 | Extend |
| `create/` | Asking, and installing the new project's packages | DS-001 | Create New |
| `autobyteus-create-app/` | The `npm create` entry | DS-001 | Create New |
| web Applications page | What the page shows, when it reads | DS-008 | Extend |
| `package/` | Building the package, now with two page builders | DS-002 | Extend |
| `type-check/` | Checking types | DS-002, DS-004 | Extend |
| `project-tools/` | The project's own tools | DS-002, DS-004 | Create New |
| `templates/` | The application templates | DS-005 | Extend |
| `local-autobyteus/` | Reaching the AutoByteus on this computer | DS-007 | Create New |
| server `node-access/`, `application-packages/` | The local request; installing | DS-007 | Extend |
| `scripts/application-sdk/` | Release and packed checks | DS-006 | Extend |

## Draft File Responsibility Mapping

The final mapping below is the first draft; no file was merged or split after it.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Why Shared | Redundant Attributes Removed? | Overlaps Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- |
| Finding and starting a tool | `project-tools/project-tool.ts` | Three users | Yes | Yes | A general process helper |
| Resolved `frontend` config | `config/application-devkit-config.ts` | One type | Yes: entry fields only with esbuild | Yes | A bag of optional builder settings |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `frontend` union | Yes | Yes | Low | — |
| `ResolvedApplicationProjectPaths` | Yes, after the two page entry paths leave | Yes | Low | — |

## Final File Responsibility Mapping

See Target Subsystem / Folder / File Mapping.

## Applied Patterns

A discriminated union with one place that chooses (`frontend-builder.ts`). Nothing else.

## Target Subsystem / Folder / File Mapping

Devkit, `autobyteus-application-devkit/`:

| Path | Kind | Change | Owner / Boundary | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `src/project-tools/project-tool.ts` | File | Add | Project tool | The table of three tools; find, start, run | Which tool to use | |
| `src/template/application-templates.ts` | File | Add | Template list | `APPLICATION_TEMPLATES` (`react`, `vue`), `ApplicationTemplateName`, `readApplicationTemplateName` | File access | |
| `src/template/template-materializer.ts` | File | Modify | Materializer | Copies `templates/<template>`; text files also `.tsx`, `.vue`, `.sql`; exports its folder rule; writes the name into a `.json` file as JSON text | The list | `TEMPLATE_ROOT` and `resolveExistingTemplateRoot` removed |
| `src/commands/create.ts` | File | Modify | Create command | See Ownership Map | A prompt library, `spawn` | |
| `src/create/create-questions.ts` | File | Add | Questions | `@clack/prompts`; the three questions | Writing files | |
| `src/create/project-package-install.ts` | File | Add | Package install | npm or pnpm; install, run a script | AutoByteus | |
| `src/commands/pack.ts` | File | Modify | Command | Next step: `install:app`, or the folder on the page | | |
| `src/commands/install.ts` | File | Add | Command | Type check, atomic pack, install, outcome | The socket | |
| `src/commands/dev.ts` | File | Modify | Command | Studio mode: `--autobyteus-data`; `--studio-url` refused | | |
| `src/local-autobyteus/local-application-install.ts` | File | Add | Local client | See Ownership Map | The request's shape | |
| `src/development/studio-development-session.ts` | File | Modify | Studio session | Sends the local request after each pack | HTTP | |
| `src/development/atomic-application-pack.ts` | File | Modify | Atomic pack | `sourceMaps` given by the caller | | |
| `src/development/studio-application-client.ts` | File | Remove | — | — | | `local-autobyteus/local-application-install.ts` and the node |
| `src/cli.ts` | File | Modify | CLI | HELP: `create … --template <react\|vue>`, `install`, `dev --host studio`; type check and page build wording | | |
| `src/config/application-devkit-config.ts` | File | Modify | Config | The union, its defaults and refusals | | |
| `src/paths/application-project-paths.ts` | File | Modify | Paths | Without the two page entry paths; export `resolveOptionalChildPath` for the esbuild builder | | `esbuild-frontend-builder.ts` |
| `src/package/frontend-builder.ts` | File | Modify | Page build | Clears `ui/`, chooses the builder | Build arguments | |
| `src/package/esbuild-frontend-builder.ts` | File | Add (moved code) | esbuild builder | Today's build, unchanged in effect | | |
| `src/package/vite-frontend-builder.ts` | File | Add | Vite builder | Config candidates, arguments, failure text | | |
| `src/package/package-assembler.ts` | File | Modify | Assembler | Passes `config.frontend` | A builder's name | |
| `src/type-check/project-type-check.ts` | File | Modify | Type check | Chooses the checker; uses the project tool | `createRequire`, `spawn` | |
| `src/type-check/project-type-check-watch.ts` | File | Modify | Watch | Uses the project tool | | |
| `src/development/application-project-watch.ts` | File | Modify | Watcher | Adds the Vite config candidates with that builder | | |
| `src/index.ts` | File | Modify | Public API | Exports the new types, `APPLICATION_TEMPLATES`, `runCreateCommand` | | |
| `src/package/backend-builder.ts`, `resource-copier.ts`, `backend-bundle-manifest-writer.ts`, `src/validation/*`, `src/commands/{typecheck,release,validate,start,config}.ts`, other `src/development/*` | File | Keep | | | | |
| `templates/react/`, `templates/vue/` | Folder | Add | Template | The small Brief Studio on the structure of `evidence/design-prototype/` | A private name, a router, a UI library | |
| `templates/basic/` | Folder | Remove | — | — | | The two templates; for the tests `tests/fixtures/plain-project/` |
| `tests/fixtures/plain-project/` | Folder | Add (moved) | Tests | Today's `basic` with its name and id filled in: a page without a framework, for the tests of the esbuild builder and the engine | An agent | |
| `tests/helpers/plain-project.mjs` | File | Add | Tests | Copies the fixture with an id and a name | | |
| `package.json` | File | Modify | Package | devDependencies for the tests: `vite`, `@vitejs/plugin-react`, `@vitejs/plugin-vue`, `react`, `react-dom`, their types, `vue`, `vue-tsc`, in the templates' ranges; new test files in `test`. One new dependency: `@clack/prompts` `^1.9.1` | Vite, React or Vue in `dependencies` | |
| `tests/application-templates.test.mjs` | File | Add | Tests | AC-002, AC-014, the list equals the folders, no placeholder left in any created file, no script named `install`, every template checks, packs and validates, AC-008 per template | | |
| `tests/vite-frontend-builder.test.mjs` | File | Add | Tests | AC-010, output and source maps, watched config paths (AC-009) | | |
| `tests/local-application-install.test.mjs` | File | Add | Tests | AC-018: each answer, its sentence and exit code; the Studio session, which goes on after a problem; against a stand-in socket in a temporary data folder | | |
| `tests/application-create.test.mjs` | File | Add | Tests | AC-002; AC-021: order and outcomes with given answers and stand-in package managers on `PATH`; cancel at each question; the command started for npm and pnpm on Windows and elsewhere; a name with a quotation mark | | |
| `tests/*.test.mjs` that create a project (8 files) | File | Modify | Tests | The plain project, except where `create` itself is tested; the HTTP client's test is removed | | |
| `README.md` | File | Modify | Docs | Commands, templates, builders | | |

Each template holds: `README.md`, `application.json`, `autobyteus-app.config.ts`, `package.json`, `vite.config.ts`, `gitignore`, `pnpm-workspace.yaml`, four `tsconfig` files, `src/agents/brief-writer/{agent.md,agent-config.json}`, `src/backend/{index.ts,brief-store.ts,index.test.ts,migrations/001_create_briefs.sql}`, `src/frontend/{index.html,styles.css,public/icon.svg}` and the page: React `main.tsx`, `App.tsx`; Vue `main.ts`, `App.vue`.

Files that may differ between the templates: `README.md`, `package.json`, `tsconfig.frontend.json`, `vite.config.ts`, `src/frontend/index.html` and the page's own source files. Every other file must exist in both and be identical.

Scripts: `typecheck`, `test`, `build`, `validate`, `dev`, `dev:studio`, `install:app`, `start`, `release`.

**The sample application:**

- Table `briefs`: `id`, `topic`, `title`, `body`, `status` (`writing`, `draft`, `approved`), `conversation_id`.
- Queries and commands: `briefs` (the list), `startBrief { topic }`, `approveBrief { id }`, `deleteBrief { id }`.
- Agent tools: `read_brief`, `write_brief { title, body }`. Each finds its brief by `context.caller.bindingId`; without one it answers an error that says to try again (the agent can be faster than the row). Writing an approved brief makes it a draft again.
- The body is plain text and shown with its line breaks; no Markdown library.
- The agent writes from what it knows and what its runtime offers, 150 to 300 words, and says so when it is not sure. Its chat answers stay short, because the brief is on the page.

Server and contracts:

| Path | Kind | Change | Owner / Boundary | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/local-application-install.ts` | File | Add | Contract | See Data Contract; exported by `index.ts` | Code beyond constants and types | |
| `autobyteus-server-ts/src/node-access/services/local-control-socket.ts` | File | Modify | Socket | Third request; 8 KiB; the 5 s rule only until the request is read; `close()` ends the open connections; path from the contract's constant | Application words | |
| `autobyteus-server-ts/src/application-packages/services/local-application-install.ts` | File | Add | Request reading | See Ownership Map | | |
| `autobyteus-server-ts/src/application-packages/services/application-package-command-service.ts` | File | Modify | Packages | `installOrReloadFolder`; its reload sets `recoverPreviouslyInactive` | | |
| `autobyteus-server-ts/src/application-orchestration/services/application-catalog-transition-service.ts` | File | Modify | Transition | The mutation's option; `packageProblem` | | |
| `autobyteus-server-ts/src/application-platform/runtime/application-platform-lifecycle.ts` | File | Modify | Lifecycle | `readiness()` | | |
| `autobyteus-server-ts/src/computers/computer-pairing.ts` | File | Modify | Computer pairing | The contract's constant | | |
| `autobyteus-server-ts/src/compositions/node-access-composition.ts` | File | Modify | Composition | One more input for the socket | | |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | File | Modify | Composition | `startNodeAccess` after the application services, with the local install; the file does not grow | | |
| `autobyteus-server-ts/tests/unit/node-access/local-control-socket.test.ts`, a test of `local-application-install.ts`, the command service's test | File | Modify / Add | Tests | AC-019, slow answers, closing during an install; each row of the answer table; `readiness()` in every state; with a real node (the existing `application-reinstall` and `application-reload-repair` tests' way): a refused second install after a working build and after a blocked one, asserting the reason's text ("Invalid JSON in application-owned agent config …"), a wrong tool name, its correction by the request and by the page's reload (AC-018, AC-023) | | |
| `autobyteus-server-ts/docs/design/node_access_model.md` (NA-5, scenario table), `docs/modules/applications.md` | File | Modify | Documents | The request, who may use it, its answers | | |
| `DESIGN.md` rule 9, third exception | File | Modify | Document | The devkit also relies on the local install request | | |

Create package and web app:

| Path | Kind | Change | Owner / Boundary | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-create-app/{package.json,tsconfig.json,tsconfig.build.json,src/index.ts,README.md,LICENSE}` | Folder | Add | Create package | `@autobyteus/create-app`, laid out and built as the other SDK packages (`src/` → `dist/index.js`), so the repository's rules for them hold unchanged; `bin` `create-app` is `dist/index.js`. Version as the others, Apache-2.0; its one dependency is `@autobyteus/application-devkit` `workspace:*`, which packs to the exact version | Logic of its own | |
| `autobyteus-web/stores/applicationsPageStore.ts` | File | Modify | Page store | `readInstalled`; `refresh` uses it | | |
| `autobyteus-web/pages/applications/index.vue` | File | Modify | Page | `focus` listener while mounted; the error box replaces the list only when nothing is listed, otherwise it stands above it | | |
| Tests of both (AC-022), `autobyteus-web/docs/applications.md` | File | Modify | Tests, document | | | |

Repository:

| Path | Kind | Change | Responsibility | Must Not Contain |
| --- | --- | --- | --- | --- |
| `scripts/application-sdk/application-sdk-release.mjs` | File | Modify | Reads every `templates/*/package.json`: sets and checks the ranges, names the template in a problem; no template found is a problem. `SDK_PACKAGES` gains the create package | A list of template names |
| `scripts/application-sdk/application-sdk-release.test.mjs` | File | Modify | Two templates in the fixture, one wrong (AC-013) | |
| `scripts/application-sdk/verify-packed-packages.mjs` | File | Modify | Per package manager: the tools folder once, then every template, created through the packed create package (`node tools/node_modules/@autobyteus/create-app/dist/index.js`). The tools folder installs that package and overrides the devkit and the contracts with the tarballs, since it names the devkit's exact unpublished version. The check "installed in the created project" leaves the create package out: a project does not depend on it. Required tarball files for each template folder. The type-error probe goes into `App.tsx` or the script block of `App.vue` | |
| `scripts/module-cycles/source-index.mjs` and its tests | File | Modify | One rule for any folder `autobyteus-application-devkit/templates/<name>` instead of the name `basic`, so that the base and the new revision are both classified; `templates/basic/src` leaves `REQUIRED_ROOTS` and no template enters it (the comparison needs each required root on both sides, P-12); a manifest whose name is a placeholder (`__…__`) is not registered as an importable package | A rule for a folder that is gone |
| `autobyteus-server-ts/tests/architecture/others/application-framework-boundaries.test.ts` | File | Modify | `.vue` count 35 and the `templateProfiles` number, measured after the change: `["devkit-template:react", "devkit-template:vue"]` | A weaker assertion |
| `pnpm-workspace.yaml`, `pnpm-lock.yaml` | File | Modify | The create package; the devkit's new dependencies. `module-cycles` needs no rule for it: it has `src/` | |
| `scripts/check_licensing.py`, `LICENSING.md`, `.github/workflows/release-application-sdk.yml` (path filter, a build step for it; its texts say "four"), `scripts/tests/test_application_sdk_release_workflow.py` | File | Modify | The fifth package | |
| `docs/custom-application-development.md` | File | Modify | See Documents below | |
| `TESTING.md` (rows at :53, :85), `RELEASE.md` (Application SDK packages) | File | Modify | "every application template" instead of "a starter"; five packages | |
| `GLOSSARY.md` (Applications) | File | Modify | **Application template** | |
| `scripts/test-catalog/`, `applications/*` | File | Keep | Already cover the new folders, or out of scope | |

**Documents.** The guide gets, near its start, "From nothing to an application in AutoByteus": `npm create @autobyteus/app@latest my-app`, its questions, the first use in AutoByteus and `dev:studio`; Node.js first, which the developer installs; the form with `--template` for scripts (npm needs `--` before the options). "Create a starter" becomes "Create an application from a template" with the two templates and what the sample shows. "React or other JSX" becomes "The page with React", "The page with Vue" and "A page without a framework": builder, config, type check, adding a plugin, where static files go. Node.js 22.12 or later (Vite 8 and vitest 5 need it). "Install from the terminal" describes `install` and `dev --host studio`, what they need and what they do not (Docker, another computer, Windows: a package file). "Release it, share it, list it" keeps its content and begins with two sentences: `release` uploads nothing; the file stays at the developer's address and our list points to it. The compatibility table gets no row here; `RELEASE.md` adds it at the release. The template README covers REQ-008 and points to the repository's full Brief Studio as the next example.

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `src/project-tools/` | Off-Spine Concern | Yes | Low | One file, but it serves `package/` and `type-check/`, which must not import each other |
| `templates/<name>/` | Content | Yes | Low | Each a complete project |
| `src/local-autobyteus/` | Off-Spine Concern | Yes | Low | One file with two users in `commands/` and `development/`; `engine/` is about an installation, this is about a running AutoByteus |
| `src/create/` | Off-Spine Concern | Yes | Low | Two files that only `create` uses |
| `autobyteus-create-app/` | Entry | Yes | Low | `npm create` needs a package of this name |

## Derived Layering

`commands → development → package | type-check → project-tools`, and `commands | development → local-autobyteus`; `config` and `paths` below them, as today.

## Legacy Removal Policy (Mandatory)

- Obsolete in this scope: the `basic` template; required `--id` and `--name`; the long `npx --package …` line in the guide; the unreachable template root; the HTTP client of Studio mode and `--studio-url`.
- Compatibility wrappers kept: `None`. The default `esbuild` builder is not a fallback: it builds pages without a framework, as the repository's applications have. The node answers one request shape; an older AutoByteus is told apart by its own `UNKNOWN_REQUEST`, not served.

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By |
| --- | --- | --- |
| `TEMPLATE_ROOT`, `resolveExistingTemplateRoot` | Dead: `dist/templates` is never written (`tsconfig.build.json` compiles only `src`; the package ships `templates/`) | `templates/<template>` |
| `resolveProjectTypeScript` | Replaced | `resolveProjectTypeChecker`, `resolveProjectTool` |
| `sourceFrontendEntryPoint`, `sourceFrontendEntryHtml` in the paths | Only the esbuild builder needs them | `esbuild-frontend-builder.ts` |
| `templates/basic` | No agent, no framework; the user wants React and Vue | `templates/react`, `templates/vue`; its files move to the tests' fixture |
| `studio-application-client.ts`, its test, `--studio-url` | Refused by every node (401) | The local install request |
| Guide: "React or other JSX" settings by hand | The React template | New section |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| `create` without `--template` writes `basic` | Today's command | `Rejected` (DEC-002) | It asks, or refuses without a terminal |
| Keep `--studio-url` and the HTTP client beside the local request | A node on another computer | `Rejected`: it has not worked since nodes need a credential | Removed |
| Optional `template` in `materializeApplicationTemplate` | Exported | `Rejected` | Required |
| Keep the entry paths in the paths type as nullable | Exported type | `Rejected` | Removed |

## Concrete Examples / Shape Guidance

**The Vite call** (proven, P-2), in the project root with inherited output:

```text
node <vite bin> build <frontendDir> --config <vite.config.ts> --base ./ --outDir <package ui folder>
     --emptyOutDir --logLevel warn [--sourcemap inline]
```

**The whole path in the terminal:**

```text
$ npm create @autobyteus/app@latest my-app

◆ Which framework?                    ● React   ○ Vue
◆ Application name?                   My App
◆ Put it into AutoByteus now?         ● Yes     ○ No

  Created my-app.
  … npm install, then install:app, with their own output …

"My App" is in AutoByteus. Open it on the Applications page.

Next:
  cd my-app
  npm run dev:studio     AutoByteus gets every saved change
  npm run dev            or try it in a browser window of its own
```

With "No", or when AutoByteus cannot take it, `npm run install:app      put it into AutoByteus` is the first of the next steps, after the reason.

**The end of `install`:** `Installed "My App" in AutoByteus. Open it on the Applications page.` The second time: `Reloaded "My App" in AutoByteus. Open it again to see the new build.`

**The end of `build`** (`pack`; not in `dev` or `release`):

```text
Generated importable package at /…/my-app/dist/importable-package
Put it into AutoByteus: npm run install:app (or pnpm install:app).
```

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Choosing the checker | `package.json` names `vue-tsc` | "`vue-tsc` can be resolved" | A parent folder's `vue-tsc` would change how a React project is checked, and every template would be checked with it in the devkit's tests |
| Styles | Every rule below `.page` | `button { … }` | The chat panel is in the same page |
| Which brief an agent writes | By the conversation the tool is called from | A brief id in the tool's input | The agent cannot change another brief, and the developer learns the pattern |
| Narrow pages | `.page.chatting` leaves 60 % of the height free below 900 px | No padding | The chat covers the end of the brief |

## Change / Refactor Sequence

1. `project-tools/project-tool.ts`; type check and watch on it. No behavior change; existing tests stay green.
2. The tests' plain project in place of the `basic` template. Split the page build; move the entry paths; config union with refusals; Vite builder; watcher.
3. Contract file, also for `computer-pairing.ts`; the reload's recovery, `packageProblem`, `readiness()`; `installOrReloadFolder`, `LocalApplicationInstall`, the socket's request, the composition order, with their tests.
4. Devkit: local client, `install`, Studio session on it; remove the HTTP client.
5. Template list, `create` with `--template`, materializer; `templates/react`, `templates/vue`; remove `templates/basic`. Then the questions, the package install and the create package.
6. Messages and HELP; scripts, module-cycles, boundary test, lockfile.
7. The Applications page's focus read. Documents.
8. Real runs: AC-003 to AC-005, AC-009, AC-012, AC-017, AC-020, AC-021, with an isolated AutoByteus built from this branch (`isolated-app start --build`, `--autobyteus-data` naming its data folder).

## Key Tradeoffs

- Two copies of the sample application against a merge step at `create`: see the deviation above.
- Vite as a child process costs about half a second per rebuild against in-process, and keeps the devkit's environment clean and the project in charge of its Vite version.
- The local request against an access code: nothing to paste and no stored credential, at the price of a small change in AutoByteus that developers get only with its next release.
- A fifth published package against a longer first line: it holds no logic and is released with the others.
- The devkit's own install grows by the test tools of two templates; only in the repository.

## Risks

- The socket is part of the access model. It gains one narrow right: install or reload a folder. The account that can open it can already ask for an access code with every right (NA-5), so nobody gains anything.
- An install during AutoByteus's start: before the socket opens the command says "not running", after that "still starting". Both tell the developer to run it again; nothing waits.
- Every package reload now takes a blocked application back when it can. If it still cannot run, it is blocked with the new reason, as after the existing repair.
- A socket path may have at most 103 bytes: isolated data folders for the real runs need a short path.
- `verify-packed` grows from 4 runs to 8: about 1 to 2 minutes more in the SDK `verify` job.
- The small Brief Studio was not prototyped; the same parts ran with another sample (P-5, P-6). AC-003 to AC-005 run it.
- A dependency's new minor can break a template between releases (R-2), as with today's starter.
- The devkit's minimum AutoByteus rises with the next SDK release, because the contracts change; that release must follow an AutoByteus release that has this change (`RELEASE.md` enforces it).

- `create` with questions installs into the developer's own AutoByteus (`~/.autobyteus/server-data`). It takes no other folder: a test runs it with a throwaway `HOME`.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, UC-002 create with questions | `Fixed` | `.sql`, `.tsx` and `.vue` were not text files for the materializer: added, with a test that no placeholder is left. The folder is checked before the questions, so nobody answers for nothing. A package install that fails must not be followed by the AutoByteus step. npm and pnpm do not start on Windows without a shell (AR-008) |
| UC-004 without questions | `Pass` | The template name is read before the folder is touched; a program without a terminal never waits for an answer |
| UC-005 type check | `Fixed` | Checker by resolvability replaced by `package.json` |
| UC-006 build, missing Vite, missing config, failing page | `Pass` | The atomic pack keeps the old package |
| UC-007 dev | `Fixed` | Vite config files were not watched |
| UC-008 use | `Fixed` | The agent may call its tool before the brief's row is stored: the tool answers "try again" instead of failing the run |
| UC-014 install, install again, not running, too old, refused, Windows | `Fixed` | The 5 s rule would cut a slow install, and 512 bytes a long path; the socket opens before the application side has started, so it answers `STARTING` (`awaitReady()` would have thrown, AR-003); a closing node would have waited for an open install, so closing ends the connections; `install` as a script name would run at every package install |
| UC-015 Studio mode, broken build | `Pass` | Nothing is sent for a failed build |
| UC-017 page | `Fixed` | A failed read hid the list (AR-004): the message stands above it. The focus read leaves the public list alone; a side-by-side window shows the application at the first click into it |
| UC-018 a mistake only AutoByteus sees, then its correction | `Fixed` | A reload succeeds for a package the node cannot use, and keeps a corrected application blocked (AR-001, AR-002): the service reads and returns the outcome, and every reload recovers. Walked: trailing comma (invalid, comes back), wrong tool name (blocked, comes back), still wrong (new reason), working and then invalid, blocked and then invalid (each time the catalog's own message, AR-001 round 2), first install refused (nothing installed), `dev:studio` (prints the problem, goes on) |
| UC-016 access code, VPN start | `Pass` | Requests and answers unchanged; the socket opens a little later in the start, still before the node listens, and the launcher repeats its requests |
| UC-009 page, UC-010 signed out | `Pass` | Same package record as the page's own install. A signed-out runtime does not block an application in AutoByteus, so it is never reported as a problem of the build |
| UC-011 existing projects | `Pass` | No `builder`: same resolved values, same esbuild call |
| UC-012 release checks | `Fixed` | Module-cycles needs one rule for both revisions (P-12); the type-error probe cannot be appended to a `.vue` file; a create package without `src/` and `dist/` broke two checks (AR-005): it is laid out as the others |
| UC-013 documents | `Fixed` | Node 22.12; the computer section at `:1137` becomes true again |
| Overlap check, dependencies, inventory | `Pass` | Every template reader listed; each removal has its replacement |

## Guidance For Implementation

- Reproduction to start from: none. Start the templates from `evidence/design-prototype/`.
- Sample texts are English and plain. The agent starts with `codex_app_server` and `gpt-6.1-terra` (DEC-004).
- Real runs use an isolated instance (`docs/isolated-app-instances.md`) and a throwaway `CODEX_HOME`, never the user's AutoByteus or CLI settings.
- Before the merge, push the ticket branch so the SDK `verify` job runs (`RELEASE.md`, Dry run), after the Secret Gate.
- No SDK version change, no compatibility-table row and no tag in this ticket.
