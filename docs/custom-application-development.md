# Custom Application Development — Milestone 1

External AutoByteus application authors use the devkit, canonical source layout, package validator, and the real standalone or Studio hosts described here.

## From nothing to an application in AutoByteus

> **Versions:** The creator, React and Vue templates and terminal installation
> start with Application SDK **0.12.0**. Use AutoByteus **1.5.24-beta.4**
> or later. See [Versions and compatibility](#versions-and-compatibility).

Install Node.js **22.12 or later** yourself. Start AutoByteus on this Mac or Linux computer, then run:

```bash
npm create @autobyteus/app@latest my-app
# or: pnpm create @autobyteus/app my-app
```

Choose **React** or **Vue**, accept **My App** or type another name, then answer **Yes**
to **Put it into AutoByteus now?** The command installs the project's packages with the
package manager you used. Switch to **Applications** in AutoByteus and open your application.
Enter a topic, ask for a change in chat, then approve the brief. Each new brief has its own conversation.

```bash
cd my-app
npm run dev:studio    # install each change; reopen the application after a reload
# or: npm run dev     # try it separately in a browser with separate data
```

If you answered **No**, use `npm run install:app` when you are ready. If package installation
failed, run `npm install` in the project first. With pnpm use `pnpm install` and `pnpm run`
instead. The writer uses Codex, model `gpt-6.1-terra`. Sign in to Codex or change the runtime
and model in `src/agents/brief-writer/agent-config.json`.

## Before you start

You build an application in a project of its own, outside the AutoByteus repository:

- **Node.js 22.12 or later**, with npm or pnpm.
- **An AutoByteus installation** for the commands that run the AutoByteus engine: `validate` (its standalone check), `dev` (standalone), `start` and `config`. Install the desktop app from the [releases](https://github.com/AutoByteus/autobyteus-workspace/releases), or point the devkit at one ([Choose the AutoByteus installation](#choose-the-autobyteus-installation)). `typecheck`, `pack`, `release` and `validate --target package` need no engine. `install` and `dev --host studio` connect to a running AutoByteus on this computer.

## Installable packages

The SDK release publishes five packages to npm under `@autobyteus` (license: see [LICENSING.md](../LICENSING.md)), one shared version number:

- `@autobyteus/create-app` for `npm create` or `pnpm create`.
- `@autobyteus/application-devkit` for the `autobyteus-app` CLI.
- `@autobyteus/application-frontend-sdk` for `startApplication(...)`.
- `@autobyteus/application-backend-sdk` for `defineApplication(...)`.
- `@autobyteus/application-sdk-contracts` for shared manifest, iframe, backend, and request-context types.

The devkit contains no AutoByteus server code. The standalone check, the standalone host and the standalone configuration run in the engine of the AutoByteus installation you already have, in a separate process, so a published devkit stays small and the host is the one your application will run on.

### Versions and compatibility

The five packages always carry the same version. A version records the application contract versions it writes and the minimum AutoByteus installation required by its devkit. A change of a contract version is a breaking change of the SDK version.

| SDK version | Manifest | Frontend SDK | Backend definition | Backend bundle | Minimum AutoByteus |
| --- | --- | --- | --- | --- | --- |
| 0.1.1 | 5 | 6 | 7 | 1 | 1.5.15-beta.8 |
| 0.1.2 | 5 | 6 | 7 | 1 | 1.5.15-beta.14 |
| 0.1.3 | 5 | 6 | 7 | 1 | 1.5.16-beta.2 |
| 0.1.4 | 5 | 6 | 7 | 1 | 1.5.16-beta.3 |
| 0.2.0 | 5 | 6 | 7 | 1 | 1.5.16-beta.4 |
| 0.3.0 | 5 | 6 | 7 | 1 | 1.5.16-beta.6 |
| 0.4.0 | 5 | 7 | 7 | 1 | 1.5.16-beta.7 |
| 0.4.1 | 5 | 7 | 7 | 1 | 1.5.16-beta.9 |
| 0.4.2 | 5 | 7 | 7 | 1 | 1.5.17-beta.1 |
| 0.5.0 | 5 | 7 | 7 | 1 | 1.5.18-beta.1 |
| 0.6.0 | 5 | 7 | 7 | 1 | 1.5.20-beta.11 |
| 0.6.1 | 5 | 7 | 7 | 1 | 1.5.21-beta.5 |
| 0.7.0 | 5 | 7 | 7 | 1 | 1.5.21-beta.9 |
| 0.7.1 | 5 | 7 | 7 | 1 | 1.5.22-beta.2 |
| 0.8.0 | 5 | 7 | 7 | 1 | 1.5.22-beta.3 |
| 0.9.0 | 5 | 7 | 7 | 1 | 1.5.22-beta.4 |
| 0.9.1 | 5 | 7 | 7 | 1 | 1.5.22-beta.5 |
| 0.10.0 | 5 | 7 | 7 | 1 | 1.5.22-beta.6 |
| 0.11.0 | 5 | 7 | 7 | 1 | 1.5.22-beta.8 |
| 0.12.0 | 5 | 7 | 7 | 1 | 1.5.24-beta.4 |

**0.4.1:** The chat panel now shows the result or error of a turn that finishes before the panel connects.

**0.4.2:** The chat button is a round icon-only button; its state is its accessible name and tooltip. The message hint stays on one line.

**0.5.0:** [Switch models and continue failed turns](#change-the-model-or-continue-a-failed-turn) in application chat.
`readConversation` now resolves to `ApplicationAgentConversationPage | ApplicationAgentConversationPageV2`.
Narrow the result before using the new fields. No manifest or contract version change.

**0.6.0:** The application chat has a microphone for dictation when AutoByteus offers it (Voice Input on); each
conversation keeps its own unsent text. An application gets it after a rebuild with this SDK and a reinstall. On an
older AutoByteus the chat has no microphone. No manifest or contract version change.

**0.6.1:** The message box in the application chat no longer shows a scrollbar while its text fits, also on scaled
screens and when zoomed. An application gets it after a rebuild with this SDK and a reinstall. No manifest or
contract version change.

**0.7.0:** An application can [require an extension](#required-extensions): `requiredExtensions` in
`application.json`, and `applicationClient.requiredExtensions.list()` for its page. AutoByteus 1.5.21-beta.9 is the
first that accepts the key; an earlier one refuses a package that declares it. No manifest or contract version
change.

**0.7.1:** A Team binding now also lists the members its definition removed (`formerMembers`), and
`applicationMemberOfRun` finds the member behind a run, so that a file or computer from a removed member can still be
placed. The chat panel connects again after the user picks a model, so it goes on showing the agent's work; an
application gets that after a rebuild with this SDK and a reinstall. No manifest or contract version change.

**0.8.0:** On a paired phone, an application's computer opens in AutoByteus's own viewer, which zooms, types and
pastes ([Computers](#computers)), and a computer screen reports its mode with `screen.onModeChanged`. An application
gets this after a rebuild with this SDK and a reinstall; AutoByteus 1.5.22-beta.3 is the first with computers on the
phone. No manifest or contract version change.

**0.9.0:** A ready-made [computer viewer](#computers): `mountComputerViewer` shows the agent's computer with its state,
Take over / Give back, Maximize and what is said when the screen ends, so an application no longer tracks who has
control. `showComputerScreen` is unchanged. An application gets it after a rebuild with this SDK and a reinstall. No
manifest or contract version change.

**0.9.1:** A computer screen that had shown its computer now ends with `removed`, not `not-available`, when AutoByteus
refuses it afterwards, for example when the computer was removed while a paired phone watched it in AutoByteus's viewer
([Computers](#computers)). An application gets it after a rebuild with this SDK and a reinstall. No manifest or contract
version change.

**0.10.0:** New: `translations` in `application.json` gives an application's
[name and description in other languages](#name-and-description-in-other-languages), and `release` puts them into the
listing entry. AutoByteus 1.5.22-beta.6 is the first that accepts the key; an earlier one refuses a package that
declares it. Removed: the type `ApplicationLaunchIssueCause` and the field `cause` on a launch issue, so an application
that uses them no longer compiles. Changed with AutoByteus 1.5.22-beta.6: `requireRunnable` checks only what is saved;
whether a runtime can run the agent is reported by the start or the first message. No manifest or contract version
change.

**0.11.0:** Rebuild to show the startup screen, chat and computer viewer in English or Simplified Chinese.
See [Your page in the user's language](#your-page-in-the-users-language) for following switches, setting a fixed
language and refreshing your own chat labels. No public type was removed. If you construct these objects yourself
(for example in tests), `ApplicationBootstrappedContext` now requires `language` and `AgentChatHandle` requires
`setTexts`. The new `language` option on `AgentChatOptions` and `ComputerViewerOptions` is optional.
The frontend SDK exports `ApplicationLanguage` and its `/agent-chat` entry exports `AgentChatTexts`.
The contracts package adds `APPLICATION_IFRAME_LANGUAGE_EVENT`, `ApplicationLanguagePayload`,
`ApplicationLanguageEnvelope`, `isApplicationLanguageEnvelope` and `createApplicationLanguageEnvelope`.
The iframe contract stays at 4. No manifest or contract version changed.

**0.12.0:** The new `@autobyteus/create-app` package starts React and Vue projects.
Replace `--template basic` with `--template react` or `--template vue` in scripts.
Remove `--studio-url`: the devkit uses the local AutoByteus
[installation request](#install-from-the-terminal) instead. Existing projects can
keep esbuild. Manifest, frontend and backend contract versions are unchanged.

**Upgrading from frontend contract 6 to 7:** Update the SDK packages and devkit together and use an AutoByteus engine that supports contract 7. Set `ui.frontendSdkContractVersion` to `"7"` in `application.json`, rebuild, validate the package and reinstall it. A contract-7 engine rejects a package that still declares `"6"`. If you handle agent events directly, treat `ERROR` as the end of the turn, not as an event followed by completion.

Every command that runs the engine prints which AutoByteus it uses (`Using AutoByteus 1.5.16 at /Applications/AutoByteus.app`). An installation older than the devkit's minimum is refused before any engine work, with a message that names both versions and tells you to update AutoByteus. A built server folder (a repository checkout) has no version and is not checked.

## Canonical project layout

```text
my-autobyteus-app/
  package.json
  application.json
  autobyteus-app.config.ts
  tsconfig.json             # names the two programs below
  tsconfig.base.json
  tsconfig.backend.json     # Node: src/backend, the config
  tsconfig.frontend.json    # DOM: src/frontend
  src/
    frontend/
      index.html
      main.tsx, App.tsx     # Vue: main.ts, App.vue
      public/
      styles.css
    backend/
      index.ts
      index.test.ts
      migrations/
      assets/
    agents/
    agent-teams/
  .autobyteus/types/        # generated application declarations (gitignored)
  dist/
    importable-package/
      applications/
        <app-id>/
          application.json
          ui/
          backend/
          agents/
          agent-teams/
```

Developers edit `src/**`, `application.json`, the `tsconfig` files and `autobyteus-app.config.ts`. The devkit also reads an `autobyteus-app.config.mjs` (a project from devkit 0.2.0 or earlier keeps working); a project with both is refused. The runtime `ui/` and `backend/` folders are generated only inside `dist/importable-package/applications/<app-id>/` because the production AutoByteus package contract still expects those names.

Do not use generated `ui/` or `backend/` trees as source. Maintained repository samples use checked-in devkit configuration when their authoring roots differ from the template defaults.

## Create an application from a template

For scripts or coding agents, specify the template. This **only writes files**; it asks
nothing and runs neither install. Choose a new or empty folder.

```bash
npm create @autobyteus/app@latest my-app -- --template react
# or: pnpm create @autobyteus/app my-app --template vue
cd my-app
npm install
npm run install:app
```

The underlying command is `autobyteus-app create <dir> [--template react|vue] [--id <id>] [--name <name>]`.
The folder `my-app` gives the id `my-app` and name **My App**. Without a terminal, supply
`--template`. Both projects contain the same small Brief Studio: a typed page and backend,
one agent, two tools, a database migration, a notification, chat and a backend test.
See the generated README for three changes to try.

The template has a `.gitignore` (`node_modules/`, `dist/`, `.autobyteus/`) and a `pnpm-workspace.yaml` that approves esbuild's install script: pnpm 11 and later fail `pnpm install` on a dependency whose build script nobody approved (pnpm 10 only warns). Keep that file in your project; npm ignores it. pnpm 11 and later also hold back a package version that is less than a day old (`minimumReleaseAge`); on the first install of a fresh SDK version pnpm adds the four `@autobyteus/application-*` versions (for example `@autobyteus/application-devkit@0.1.1`) to `minimumReleaseAgeExclude` in that same file and goes on, and the entries can stay.

The template frontend calls `startApplication(...)` once. It does not include a dev-only alternate startup path.

Local application ids must start with a letter or number and contain only letters, numbers, underscores, or hyphens. The id becomes the generated package directory name under `applications/<app-id>/`.

## TypeScript

The template is TypeScript in the page and the backend, and its scripts check it:

```bash
pnpm typecheck   # autobyteus-app typecheck: both programs, errors with file and line
pnpm test        # vitest run: the backend handler tests
pnpm build       # type-checks, then packs; a type error writes nothing
```

`pnpm dev` checks the types beside the reload ([Develop in either real host](#develop-in-either-real-host)). The type check is your project's own TypeScript (`tsc -b`, or `vue-tsc -b` when declared); the devkit brings none, and a project without `typescript` installed is told to add it.

**Two programs.** `tsconfig.json` only names `tsconfig.backend.json` (Node types, no DOM: `document` in backend code is an error) and `tsconfig.frontend.json` (DOM). Both extend `tsconfig.base.json`, which sets `noEmit`: esbuild or Vite builds the code, so `tsc` only checks. Keep `noEmit` in a `tsconfig` of your own, or `tsc -b` writes `.js` files next to your sources. The frontend program also has Node types, because the page imports the backend's types (below) and those files use Node; the cost is that a Node global such as `process` in page code is not flagged.

**Typed backend calls.** A query or command declares its input type, and the page names the backend once:

```ts
// src/backend/index.ts
export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    listLeads: async (input: { limit: number }, context) => readLeads(context, input.limit),
  },
});

// src/frontend/app.ts
import type backend from '../backend/index.js';   // import type: the backend is never bundled into the page

startApplication<typeof backend>({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: async ({ applicationClient }) => {
    const leads = await applicationClient.backend.query('listLeads', { limit: 5 });
  },
});
```

A wrong query name, a wrong or missing input field and a wrong use of the result are type errors. The result is typed as it arrives as JSON: a `Date` becomes a `string`, a function or `undefined` field is dropped. Without `<typeof backend>` the client stays untyped (any name, `unknown` results), as before. **A declared input type is not checked when the call arrives:** the host passes on whatever the page or another caller sent, so check what you rely on (a schema library such as zod, or your own checks) in handlers whose input you do not control.

**Shared types.** Put types both sides use in a file both programs read, for example `src/backend/types.ts`, and import them with `import type` in the page. Use `import type` for every SDK type import too (`verbatimModuleSyntax`).

**Application declarations.** Every devkit command that checks types (and `create`, and `dev` on each saved change, when the file's content changes) writes `.autobyteus/types/application-declarations.d.ts` from `application.json`'s `agentTools` and `configurationFields`. With it, an agent tool handler's input is typed from the tool's `inputSchema`, a handler for a tool `application.json` does not declare is a type error, and `context.configuration` values and secret keys are typed by field (each value `| null`, also one with a `default`: see [Using the configuration in the backend](#using-the-configuration-in-the-backend)). Do not edit or commit the file (the template gitignores `.autobyteus/`); without it the same code compiles untyped.

**Tests.** `createTestHandlerContext` from `@autobyteus/application-backend-sdk/testing` builds the context a handler receives, from only the parts a test gives; a part it did not give fails with a message that names it:

```ts
import { createTestHandlerContext } from '@autobyteus/application-backend-sdk/testing';
import backend from './index.js';

const context = createTestHandlerContext({ storage });
await expect(backend.queries.listLeads({ limit: 1 }, context)).resolves.toHaveLength(1);
```

### The page with React

The React template starts at `src/frontend/index.html`, with `main.tsx` mounting `App.tsx`.
Vite uses `@vitejs/plugin-react`; the project's `tsc -b` checks the JSX and typed backend calls.

### The page with Vue

The Vue template starts at the same HTML file. `main.ts` mounts `App.vue` with
`@vitejs/plugin-vue`. Naming `vue-tsc` in dependencies or devDependencies selects
`vue-tsc -b`, including expressions in Vue templates.

Both set `frontend: { builder: 'vite' }` in `autobyteus-app.config.ts`. Vite is a project
dependency, not part of the devkit. To add a plugin, install it with `npm install -D <package>`,
import it in `vite.config.ts` and add it to `plugins` alongside the framework plugin.
The devkit also accepts `.mts`, `.js` and `.mjs` configs. It watches the config and rebuilds
with relative links. Put static files in `src/frontend/public/`; Vite copies them to the UI root.

### A page without a framework

Leave out `frontend.builder` or set it to `'esbuild'`. Only this builder takes
`frontend.entryPoint` and `frontend.entryHtml` (defaults: `app.ts` and `index.html`).
It bundles the entry as `app.js` and copies static files from the frontend folder.

**Projects from devkit 0.2.0 and earlier** keep working unchanged: without a `tsconfig.json` nothing is type-checked, and an `autobyteus-app.config.mjs` is still read. To adopt the checks, copy the template's four `tsconfig` files and its `typecheck` and `test` scripts.

## Pack an importable package

```bash
autobyteus-app pack
```

`pack` builds and checks the package with the devkit's own checks and needs no AutoByteus installation, so it runs on any machine and in any CI. A project with a `tsconfig.json` is type-checked first, as `autobyteus-app typecheck` does ([TypeScript](#typescript)); a type error stops `pack` before it writes anything, and a project without a `tsconfig.json` packs as before. The package carries no source maps; `pack --source-maps` adds inline maps (they expose your source). Default output:

```text
dist/importable-package/applications/<app-id>/application.json
dist/importable-package/applications/<app-id>/ui/index.html
dist/importable-package/applications/<app-id>/backend/bundle.json
dist/importable-package/applications/<app-id>/backend/dist/entry.mjs
```

Import `dist/importable-package` into AutoByteus. Do not import the source repository root.

Packing publishes atomically. The devkit assembles and validates into a
uniquely named staging directory, writes generated metadata such as the package
README using the final canonical package-root name, and only then swaps the
validated directory into place. A failed build or validation leaves the
previous package intact, and successful publication removes staging/previous
scratch directories. Runtime hosts treat the resulting package as immutable
input.

## Validate before distribution

```bash
autobyteus-app validate --package-root dist/importable-package
autobyteus-app validate --package-root dist/importable-package --target package
```

The devkit validator checks package-root shape, application manifest v5 fields, generated UI files, the backend bundle manifest v1 seven-flag exposure authority, backend entry file presence, v6 frontend-SDK and v7 backend-definition versions, application-owned agent-tool declarations, and manifest path containment.

When the application enables standalone (the template does) or you pass `--target standalone`, `validate` then runs the engine's standalone package check in your AutoByteus installation, with the engine's own diagnostics and the same pass/fail result AutoByteus gives when it runs the package. `--target package` runs only the devkit's checks and needs no installation. Server import/discovery validation remains the authoritative production gate.

## Release it, share it, list it

`release` uploads nothing. You host the file and our public list points to it.

A packed application reaches other people in three ways. None needs a GitHub link: AutoByteus no longer imports an
application from a repository URL.

1. **Release the package file.** Set `version` in `package.json` (`x.y.z`), then:

   ```bash
   pnpm release        # autobyteus-app release
   ```

   It type-checks, packs without source maps, and writes `dist/<app-id>-<version>.tar.gz` in the layout AutoByteus
   installs: under `applications/` exactly one folder, `applications/<app-id>/` (at its root also the `README.md` the
   devkit writes), only files and folders (no links), at most 100 MiB. It prints the file's size, its sha256 and a
   listing entry for step 3 (with your [translations](#name-and-description-in-other-languages), when you have some),
   with `<publisher>` and `packageUrl` for you to fill in. A version that is not `x.y.z`, a
   type error or a failed check leaves no file. `release` publishes nothing: upload the file where anyone can download
   it without signing in, for example as a release asset of your repository, and that address is the `packageUrl`.
2. **Share the file.** Send the `.tar.gz` to a person. They save it on the computer their AutoByteus node runs on and
   install it on the **Applications** page with **Install from file or folder**, entering the file's absolute path:
   AutoByteus warns that it has not checked the application, then runs the package checks (everything except the
   listing's checksum). A second file of the same application asks to replace the first and keeps the application's data
   and configuration.
3. **Ask for a listing entry.** Applications in AutoByteus's signed list appear as cards on the Applications page, with
   one-step Install and Update. Open a pull request on `AutoByteus/autobyteus-applications` that adds the entry
   `release` printed (`id` as `<publisher>/<app-id>`, `version`, `icon`, `requires`, `packageUrl`, `sha256`; the fields are in
   [Application Listing](../autobyteus-server-ts/docs/modules/application_listing.md)). The repository's checks download
   your file and prove its checksum, its layout and that `requires` equal what your manifest declares; a maintainer then
   signs and releases the list. Release a new package file and add its entry with a higher `version` to offer an update.

To try an entry before it is released, point a development node at a listing you signed with your own key
(`AUTOBYTEUS_APPLICATIONS_LISTING_URL` and `AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY`, read at start); the repository's
README shows how. To install your own build on a node you control, use **Install from file or folder** with the absolute
path of `dist/importable-package` on that node.

## Develop in either real host

```bash
autobyteus-app dev
```

The default command builds a disposable package, starts the real selected-application standalone host in your AutoByteus installation's engine, prints the URL, opens the browser, and rebuilds and restarts the host when resolved application inputs change. No backend URL or application ID override is required. A failing rebuild keeps the previous package and reports the error. Ctrl-C (or closing the terminal) stops the host; no host process is left running. If the engine process itself stops unexpectedly, `dev` says so and keeps watching; the next change starts a new host.

With a `tsconfig.json`, `dev` (in both hosts) also runs your project's `tsc -b --watch` or `vue-tsc -b --watch`. Its lines start with `[typecheck]`: a type error is shown there and cleared when you fix it, but it never stops or delays a reload, so you can try a half-finished change. Editing `application.json` refreshes the [application declarations](#typescript). `dev` builds with inline source maps.

**Handler errors.** When a backend handler throws, the caller gets the error's message only, as before. Its stack, with secrets redacted, goes to the application's `logs/worker.stderr.log` and, in the standalone host (`dev`, `start`), to that terminal too; with source maps (`dev`, `pack --source-maps`) it names your `.ts` file and line. In Studio the stack is in the worker log only. This needs an AutoByteus that reports stacks (1.5.16-beta.6 or later, the minimum of SDK 0.3.0); with an older one the log has the message only.

`dev` opens the application in a Chrome or Edge window that it controls. On a machine without Chrome or Edge (a server, a container, a CI job) a literal `pnpm dev` starts the host and then exits with code 1; run `pnpm dev --no-open` (npm: `npm run dev -- --no-open`) there. It starts the same host, prints the URL and keeps running until Ctrl-C, and you open the URL in your own browser. To use a Chrome or Edge in a non-standard place instead, set `AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE` to its executable.

## Install from the terminal

`npm run install:app` runs `autobyteus-app install`: it checks types, builds the project and
asks the running AutoByteus on this computer to link the built folder. It needs no address,
password or access code. Run it from the same computer account as AutoByteus. For another
local data folder, use `npm run install:app -- --autobyteus-data <folder>`.

Run it again to reload that folder, keeping the application's data. This stops running
work and closes the application; open it again on **Applications**. `npm run dev:studio`
(`autobyteus-app dev --host studio`) does this at startup and after each saved change.
It accepts the same data-folder option. Remove the old `--studio-url` flag; remote URLs are no longer accepted. Ctrl-C stops watching, not the installation.
A failed build leaves the last one in place. If AutoByteus takes a build but cannot use it,
correct the reported problem and install again. The folder itself is linked, so keep it in place.

For an older AutoByteus, update it or install the folder on **Applications → Install from file
or folder**. For Docker, another computer or Windows, run `npm run release` and install the
resulting file there instead.

Both development modes use the same atomic package publication path. A watched
rebuild never exposes a partially assembled package to either host.

## Run an existing build standalone

```bash
pnpm build
pnpm start
```

`start` validates `dist/importable-package` and runs it, in your AutoByteus installation's engine, without rebuilding or watching. Ctrl-C stops it, and an engine that stops by itself ends `start` with exit code 1. Mutable database, vault, logs, and application state live under `.autobyteus/standalone-data` by default; the package remains read-only.

Studio is assembled by `buildStudioServer`; standalone uses
`buildStandaloneApplicationServer` behind `startStandaloneApplicationHost`.
Each host builds one `ApplicationPlatformRuntime`. Runtime construction prepares
services and managers but starts no agent or team run. Application business
demand creates new runs, and post-listen recovery may restore recorded runs.
The process-owned `AgentToolsMcpRuntime` and scoped session managers preserve
the internal `/mcp/agent-tools/:sessionId` callback; Studio-only `/mcp/gateway`
is a separate external-client surface.

## Choose the AutoByteus installation

`validate` (standalone check), `dev` (standalone), `start` and `config` find the installation in this order:

1. `--autobyteus <path>`
2. the `AUTOBYTEUS_INSTALLATION` environment variable
3. the desktop app at its standard install location: macOS `/Applications/AutoByteus.app` or `~/Applications/AutoByteus.app`

`<path>` is an installed desktop app (the macOS `AutoByteus.app`, or its executable), an **extracted** Linux AppImage folder, or a built `autobyteus-server-ts` folder (a repository checkout). AutoByteus for Windows has no engine for the devkit (it runs in its own Linux), so on Windows only a built `autobyteus-server-ts` folder works. Linux has no standard location, and a packed `.AppImage` is refused: extract it first (`chmod +x <file>.AppImage && ./<file>.AppImage --appimage-extract`, which needs no FUSE) and pass the `squashfs-root` folder it creates. An explicit location that is wrong is an error; the devkit does not fall back to another one. Without any installation, the command exits with code 1 and a message that says how to install AutoByteus or point to one.

Applications inside the AutoByteus repository name the repository's server in their scripts (`autobyteus-app dev --autobyteus ../../autobyteus-server-ts`), which needs the server built (`pnpm -C autobyteus-server-ts build`). A built server folder runs on your own Node: use Node.js ≥ 22.16 for it, so a running host and `config` wait for each other's database writes (up to 5 s) instead of refusing them as busy; an installed AutoByteus brings its own runtime.

## Use it in CI

```bash
npm ci
npm run build                      # autobyteus-app pack: no AutoByteus needed
# the engine check, with an extracted Linux AppImage (x64 or arm64) of an AutoByteus release at or above the devkit's minimum
# (in GitHub Actions this step needs GH_TOKEN, see below)
gh release download <release-tag> --repo AutoByteus/autobyteus-workspace --pattern '*linux-x64*.AppImage'
chmod +x ./*.AppImage && ./*.AppImage --appimage-extract
npx autobyteus-app validate --package-root dist/importable-package --autobyteus squashfs-root
```

Skip the last three lines to check only the devkit's rules (`validate --target package`).

In GitHub Actions, `gh` has no credential unless the step passes one, and `gh release download` then fails. Give the step the workflow's own token:

```yaml
- name: Check the package with the AutoByteus engine
  env:
    GH_TOKEN: ${{ github.token }}
  run: |
    gh release download <release-tag> --repo AutoByteus/autobyteus-workspace --pattern '*linux-x64*.AppImage'
    chmod +x ./*.AppImage && ./*.AppImage --appimage-extract
    npx autobyteus-app validate --package-root dist/importable-package --autobyteus squashfs-root
```

## Import into AutoByteus

In AutoByteus, open the **Applications** page, choose **Install from file or folder**, enter the absolute path of `dist/importable-package`, and choose **Install**. Install the generated package root, never the source project. After a rebuild, choose **Reload** in the application's ⋯ menu.

## Portable launch defaults

Each execution-resource slot names the agent or team of the package it uses
(`defaultExecutionResourceRef`), and the package declares complete launch
defaults for it. Standalone uses those package defaults directly and does not
copy Studio settings. In Studio the user changes only run settings (model,
Thinking and the model's other settings, per member of a team) and the folder,
saved as a sparse, host-owned override; resetting it reveals the original
package default. A saved override the node cannot read stays visible for
correction rather than being silently repaired or deleted.

## Agent-published artifacts

When an application agent needs to publish files back to the application, configure the agent with the canonical local tool name:

```json
{
  "toolNames": ["publish_artifacts"]
}
```

The agent must call the plural batch contract even for a single file:

```ts
publish_artifacts({
  artifacts: [{ path: "relative/or/absolute/file.md", description: "Optional summary" }]
})
```

Each artifact item accepts only `path` and optional `description`; blank descriptions normalize to `null`. Paths may be relative to the current run workspace or absolute. Relative inputs are resolved against the workspace root before storage, and published artifact summaries/revisions expose the normalized absolute source path. Absolute paths may point inside or outside the workspace when they resolve to a readable file for the runtime server; publication snapshots the file into run memory at publish time. Application handlers should treat `path` as the source identity/display path and apply any app-specific artifact meaning in app-owned resolvers.

The old singular `publish_artifact` tool is not registered, exposed, allowlisted, discoverable, or mapped as an alias. Existing custom agent configs that still list only `publish_artifact` must be migrated to `publish_artifacts` before they can publish artifacts.

Application backends observe durable published artifacts through `artifactHandlers.persisted`, `publishedArtifacts.list(...)`, and `publishedArtifacts.readRevision(...)`.

For a Team, the run that published a file is a member's run. Find the member with
`applicationMemberOfRun(binding, runId)`, not by searching `binding.runtime.members`: the member may have left the Team
since, and `members` lists only the current ones.

## Application-owned agent tools

An application can publish business-specific tools to its own Agent and Team
runs without registering them as process-global tools or hosting another MCP
server. Declare a static catalog in `application.json`:

```json
{
  "manifestVersion": "5",
  "agentTools": [
    {
      "name": "get_record_context",
      "description": "Read the current application record context.",
      "inputSchema": {
        "type": "object",
        "properties": {},
        "required": []
      }
    }
  ]
}
```

Implement the exact declared name in the v7 backend definition:

```ts
export default defineApplication({
  definitionContractVersion: '7',
  agentToolHandlers: {
    get_record_context: async (_args, context) => ({
      content: [{
        type: 'text',
        text: `Binding: ${context.caller.bindingId}`,
      }],
      structuredContent: {
        bindingId: context.caller.bindingId,
      },
    }),
  },
})
```

The declaration and handler name sets must match exactly. The portable input
schema supports object, array, string, integer, number, and boolean properties
with the constraints represented by the shared contracts. Runtime arguments
are validated against that declaration before the worker handler runs, and
results are checked as bounded MCP-safe content before they leave the worker.

The host derives `context.caller.applicationId`, `bindingId`, `agentRunId`, and
optional `memberAddress` from the live application binding. Do not accept those
values as model-supplied routing arguments. A declaration is also not a grant:
the name must be selected through the normal `toolNames` configuration, either
the Agent's own or, for a Team member, the Team's (its `team-config.json`, for
every member).

Claude and Codex application runs receive selected application tools through a
live tokenless Agent Tools MCP run-session on the process-owned dedicated
loopback listener. The headerless deterministic route is routing identity, not
an authorization credential; local listener admission, the active in-memory
record, and the application gateway's current binding/producer checks provide
the live boundary. AutoByteus-native application runs receive bound local tools
over the same application catalog, authorization, schema, worker, and result
boundary. A native agent finds them with its `search_tools` and calls them with
`call_tool`: the model reads the name, description and input schema exactly as
the application declared them (a property without a description gets a generic
one), and a call whose arguments do not satisfy the schema is answered with the
validation problems and that schema. Write the descriptions for a model that
sees nothing else. Application tools never enter the process-global registry.
Platform/static names are reserved, and an application-local name can override
a configured external MCP tool only inside that owning application's session;
other applications and general-process runs do not inherit it.

Package import, reload, removal, and repaired-app re-entry close only the
affected application-tool lane and drain its already admitted calls before
stopping the affected worker. The containing run-session stays active for its
other routes. Exact Agent/Team run stop deactivates the whole run-session, and
platform shutdown orders application drain, worker/run cleanup, and process
listener close through their distinct owners. Calls are completion-coupled and
are not retried automatically, so mutating handlers must define their own
safe/idempotent business semantics.

Brief Studio is the maintained read-only example. Its Agent first calls
`get_brief_context`, then uses an already-authorized runtime foundation
operation to create the required workspace artifact. Relative publication,
application reconciliation, notification, and UI refresh produce the visible
business-state change. The chosen foundation operation is not part of the
application contract, and the context tool itself does not mutate the Brief or
the UI.

## Application configuration and secrets

An application declares its own settings in `application.json`, under the optional top-level key
`configurationFields` (manifest version `5` is unchanged). Studio shows them in a "Settings" section of the setup
page and of the in-app Settings panel, and blocks entry until every required field has a valid value. Non-secret
values are stored as the application's host-managed settings; **secret values are stored only in the platform vault**.

```json
"configurationFields": [
  { "key": "disclosureName", "label": "Your name", "kind": "text", "required": true, "maxLength": 80 },
  { "key": "draftTone", "label": "Draft tone", "kind": "choice", "default": "friendly",
    "options": [{ "value": "friendly", "label": "Friendly" }, { "value": "direct", "label": "Direct" }] },
  { "key": "platforms", "label": "Platforms to search", "kind": "multiChoice", "default": ["reddit"],
    "options": [{ "value": "reddit", "label": "Reddit" }, { "value": "hackernews", "label": "Hacker News" }] },
  { "key": "maxLeads", "label": "Maximum leads", "kind": "number", "integer": true, "min": 1, "max": 50, "default": 10 },
  { "key": "tavilyApiKey", "label": "Tavily API key", "description": "Optional. Used by the search tool only.", "kind": "secret" }
]
```

Each field has a `key` (`^[A-Za-z][A-Za-z0-9_]{0,63}$`, unique), a `label`, an optional `description`, a `kind`, an optional
`required` (default `false`) and an optional `default`. Kinds and their options:

| Kind | Value | Options |
| --- | --- | --- |
| `text` | string | `maxLength`; `pattern` (a regular expression that must match the whole value) |
| `number` | number | `min`, `max`, `integer` |
| `boolean` | true/false | — |
| `choice` | one option value | `options` (non-empty, unique `{ value, label }`) |
| `multiChoice` | set of option values | `options` (as above) |
| `secret` | write-only; never a value in any API | **no `default`**: a default would ship a value in the package |

A `default` must satisfy the field's own validation. An invalid declaration (duplicate key, unknown kind or property, a
default on a secret, a default that breaks its validation, a bad `pattern`, empty `options`) makes `autobyteus-app
validate` and `pack` fail, and makes the server quarantine the application at import, with a diagnostic that names the
field. A package never contains a configuration value or a secret, only declarations.

### Using the configuration in the backend

Every handler and lifecycle hook receives `context.configuration`:

```ts
const { values, secrets } = await context.configuration.read();
// values: { disclosureName: "Ryan", draftTone: "friendly", ... }   null = no valid value
// secrets: { tavilyApiKey: "SET" | "NOT_SET" | "UNAVAILABLE" }

const tone = values.draftTone ?? "friendly"; // every value may be null, also one with a default

if (secrets.tavilyApiKey === "SET") {
  const key = await context.configuration.resolveSecret("tavilyApiKey"); // an ApplicationSecret
  const response = await fetch("https://api.tavily.com/search", {
    headers: { Authorization: `Bearer ${key.reveal()}` },
  });
}
```

- `read()` returns the current effective values (the saved value, else the default; `null` when the saved value no longer
  satisfies the declaration, for example after an update changed a `choice`'s options or a `number`'s limits: the host
  does not fall back to the default then) and each secret's state. Check for `null` before you use a value. Every call reads the latest saved values: a change made on the
  setup page is seen on the next call, without reloading the application.
- `resolveSecret(key)` resolves one declared secret at the moment of use. Resolve it right before you use it and do not
  keep it. The result is an `ApplicationSecret`: it renders as `<redacted-secret>` when stringified, serialized or
  inspected, and gives the plain value only through an explicit `reveal()`.
- Failures are typed and carry no value: `ApplicationConfigurationError` (exported by `@autobyteus/application-backend-sdk`)
  with `code` `NOT_DECLARED` (the key is not a declared secret field), `NOT_SET` or `VAULT_UNAVAILABLE`; `error instanceof ApplicationConfigurationError` works in your bundled backend too (it matches by name and code, not by class identity).
- The application identity comes from the host, never from your input: an application can only read and resolve its own
  declared fields.

### Agents use secrets only through app tools

Do not hand a secret to an agent. Declare an application-owned agent tool and let the handler resolve the secret, call the
external service and return only the result: the model sees the tool result and never the key.

### What the platform keeps out, and what it does not

The worker records every secret it resolves and replaces **exact** occurrences of the value (and its JSON-escaped form) with
`<redacted-secret>` in everything it writes: query, command, route, GraphQL and tool results, notifications, WebSocket
messages, `console` output and the worker log files. The setup page never shows a stored secret again; no API returns it.

Limits, so that you can rely on them correctly:

- Only exact values are redacted. A transformed copy (encoded, split, partial, converted to a number) is not recognised.
- A very short or numeric secret over-redacts: every occurrence of its text inside results and output becomes the marker
  (for example a binding ID `b-1234` for a secret `1234`). Protocol fields and numbers are never changed.
- Application backends are trusted code running as the same OS user (see the boundary below). The platform guards its own
  delivery paths; it does not stop an application from sending a secret elsewhere on purpose.
- Removing an application's package removes the vault entries of its secrets. So does a package reload or a
  single-application reload after which the application is gone from its package (its folder deleted, or its
  `application.json` missing). A reload whose package folder is gone or cannot be read is refused and removes nothing. An application whose manifest is present but invalid is not gone: its secrets are kept
  and read `Set` again once the manifest is fixed. Non-secret values are kept with the application's other platform
  state. After a re-import the secrets read `Not set`. A transition that fails and is rolled back removes nothing.
- Standalone hosts have no setup page: configure a standalone application with `autobyteus-app config` (below). Until
  then its backend sees the declared defaults and every secret `Not set`.

### Standalone configuration

`autobyteus-app config` lists and changes a standalone application's configuration in its standalone data dir, with
the host stopped or running:

```bash
autobyteus-app config list
autobyteus-app config set draftTone direct
autobyteus-app config set-secret tavilyApiKey < tavily-key.txt   # or type it at the hidden prompt
autobyteus-app config clear draftTone
autobyteus-app config list --dev                                  # the `dev` session's data dir
```

It runs in your AutoByteus installation's engine, like `start` (`--autobyteus <path>`, [Choose the AutoByteus
installation](#choose-the-autobyteus-installation)); an AutoByteus from before this command is refused with one line
asking to update AutoByteus, before any secret is asked for. It validates with the same rules as Studio, stores values
in the application's platform state and secrets in the data dir's vault, and never takes a secret as an argument or
prints one: the secret reaches the engine only over the devkit's private channel to it. A running host sees the change
on its next read. It opens the database and vault a host of that data dir would open in the same environment
(`APP_ENV` names the database). The optional test sharing address changes only the provider key source, not where application secrets are saved. See the devkit README for every option.

## When the user leaves or stops your application

Studio keeps an application running until the user stops it (autobyteus-732):

- **Leaving does not stop it.** The user can open other AutoByteus screens while your application works. Your backend
  and its jobs keep running, and your page stays alive in the window, hidden: its timers and live updates continue, and
  entering again shows the same page with its typed text and scroll position. The page restarts only on **Reload page**
  (your backend is not restarted by it), a window reload or a restart of AutoByteus. A restart of AutoByteus stops every
  application backend; it starts again when the user enters the application or your application is started on demand.
- **Stop is the user's explicit action.** It ends the agent and team runs your application started and its backend, and
  closes its page. Until the user enters the application again, your application's own events and tool calls do not start
  it again: its tools answer `APPLICATION_STOPPED`, and requests to its backend are refused with `409 APPLICATION_STOPPED`.
  Everything the application saved is kept, and entering starts a fresh backend.
- **Your agents' default folder is `workspace/`.** An application's folder is `applications/<name>/` in the node's data
  folder, where `<name>` is your application's own id in lower case (`lead-radar`; `-2`, `-3` are added only when two
  installed packages use the same id). Agent and team runs your application starts work by default in its `workspace/`
  subfolder. Your database, logs and the engine's own files are in other subfolders, which the agents' default folder
  does not include.
- **Your runs are not in the user's run list.** The agent and team runs your application starts are listed under it as
  *Agent activity* and open read-only: the user sees them work live, but cannot type into them, stop their turns from
  the run view, or delete them while your application is installed. A Settings switch, *Show application runs*, lists
  them in the run history too; deleting one there tells the user to delete it in your application. Your application
  deletes them itself ([below](#delete-the-runs-your-application-started)).

Nothing here changes the manifest or the page contract.

## When the user installs a new version of your application

Installing over an installed application (a second package file, **Update** or **Reinstall** from the list, **Reload** of
a folder, or installing that folder again and confirming **Replace**) keeps its data, its configuration and its bindings, and your new version reaches the conversations without a
restart of AutoByteus (autobyteus-87):

- **A running application is stopped first,** exactly as the user's Stop does, and stays stopped until the user enters it
  again. Your open bindings end (`RUN_TERMINATED`); `reopen` continues each one. An application that was not running is
  not stopped: its open conversations are restarted on the new version and stay open, and one the node cannot restore
  ends as an idle shutdown ends it.
- **Instructions are read at each agent's start,** so a new conversation gets your new agent and team texts on every
  runtime. A continued conversation keeps its history; what it is told depends on the runtime. Codex and AutoByteus's own
  runtime give it the new texts. Claude Code keeps the ones it began with until it compacts the conversation, Antigravity
  and Grok Build keep them for the whole conversation, and DeepSeek Harness gives it the old ones and then the new ones.
- **A team's members follow your new definition.** `binding.runtime.members` lists the current ones and
  `binding.runtime.formerMembers` those that left, each with the address it had; the members are told of the change. You
  cannot write to a member you removed (the input is refused); if a later version adds it again, it comes back with its
  conversation. A member removed or replaced while it works finishes its turn, so its files and computers can still
  reach you: `applicationMemberOfRun(binding, agentRunId)` (backend and frontend SDK) finds a run's member in both
  lists. To collect what was published while you were away, read the runs of both lists. `formerMembers` is absent when
  no member left, and on an older AutoByteus.

## Continue a conversation with your agent

A binding your application started stays the user's conversation with that agent after its run stops (autobyteus-789,
frontend SDK contract 7). Your page shows it and the user can write to it again.

- **Read it:** `client.agentCommunication.readConversation(address, { before })` returns one page of the stored
  conversation, newest last: `entries` (`USER_MESSAGE`, `AGENT_TEXT`, `TOOL_CALL` with its `arguments` and `outcome`,
  `TURN_FAILURE` with the node's reason), `earlier` (the cursor for the page before, or `null`), `working` (a turn is
  running) and `ended` (the run is stopped; a failed run is not: it still takes a message). Messages that other agents sent your agent are not entries. A team binding
  needs a `memberAddress`. A cursor the node can no longer use is refused with `ApplicationAgentConversationError` code
  `HISTORY_PAGE_EXPIRED` (the SDK exports it as `CONVERSATION_PAGE_EXPIRED`): read the newest page again.
- **Live tool steps:** the agent stream carries `TOOL_STARTED { invocationId, toolName, arguments }` and
  `TOOL_FINISHED { invocationId, toolName, outcome, error }` (`SUCCEEDED`, `FAILED`, `DENIED`, `INTERRUPTED`). Arguments
  larger than 256 KiB arrive as `null`.
- **Turn ends:** every turn that starts (`TURN_STARTED`) ends with exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED`
  (stopped) or `ERROR { message }` (the turn failed, with the node's reason), on every runtime. `ERROR` is the failed
  turn's end, not a note within it: no `TURN_COMPLETED` follows it. A Save in your app's Settings that changes a
  working agent's runtime or model stops the agent (autobyteus-98): its turn can end as `TURN_INTERRUPTED`, and the work
  goes on in a new turn that neither you nor your user started (when the new runtime does not start, see *A saved
  runtime or model reaches your conversations*). A failure of the run itself, outside a turn, reaches
  your backend as `RUN_FAILED` (the binding is `FAILED`). A `TURN_COMPLETED` can also come with no turn before it: the
  conversation's runtime or model changed. Read the conversation again; do not count it as an answer.
- **A failed run can work again:** `RUN_FAILED` means a real failure, also of a turn (besides the page stream's
  `ERROR`): a turn failed, a message could not be sent to an agent, or a turn stopped to wait for your user because
  its context could not be compacted (your user writes to try again). An error the runtime recovers from within a turn (a lost connection it retries, a tool call it answers with
  an error) is not one. `FAILED` is not the run's end: when the run works again (your user writes or continues the turn,
  or another member of the team works on), or when its conversation is switched to another runtime or model, the binding
  is `ATTACHED` again with no last error, and no event says so;
  `context.agentExecution.get(bindingId)` reads it. Your application's tools work all along, also while the binding
  reads `FAILED`. A later failure sends `RUN_FAILED` again.
- **Write to a stopped run:** `client.agentCommunication.reopen(address)` from the page, or
  `context.agentExecution.reopen(bindingId)` in your backend, restores the binding's run with its memory and attaches it
  again; then subscribe to its events again (the old stream closed with `BINDING_ENDED`) and send as usual. A binding
  that is not ended is returned as it is. If the node cannot restore the run, the call rejects with
  `ApplicationAgentTargetError` code `RUN_NOT_RESTORED` and the node's reason (for example a runtime that is not signed
  in): show the reason; the binding stays stopped.
- **Stop a turn:** `client.agentCommunication.interrupt(address)` stops the current turn; the run stays open. For a team
  binding without a `memberAddress`, every member that is working stops.
- **Free a quiet run:** `context.agentExecution.shutDownIfIdle(bindingId)` stops the run only when it has nothing to do
  (no turn, no queued input, no pending command, no running background task) and resolves `{ shutDown: true, binding }`.
  Your backend receives `RUN_TERMINATED` with `payload.reason` `"idle_shutdown"`. It works on an `ATTACHED` or a
  `FAILED` binding (after `RUN_FAILED`, it ends the failed run). A run that is still busy, or a binding that is already
  ended, is left as it is (`shutDown: false`): ask again after the run's next turn ends. Reopen brings the
  conversation back when the user writes.
- **Errors:** `ApplicationAgentTargetError` (from either SDK) has a `code`: `APPLICATION_NOT_AVAILABLE`,
  `TARGET_NOT_AVAILABLE`, `INVALID_TARGET` or `RUN_NOT_RESTORED`.

### Change the model or continue a failed turn

The frontend SDK requests version 2 of the conversation. From SDK 0.5.0, the resolved type of
`readConversation` is `ApplicationAgentConversationPage | ApplicationAgentConversationPageV2`.
Use `"version" in page && page.version === 2` before reading the new fields. A version 2 page adds:

- `model`, the conversation's launch (or `null` without a stored launch);
- `failure` on `TURN_FAILURE` entries, including the facts for the card;
- `NOTICE` entries for `MODEL_CHANGED` and `CONTINUED`. Handle these in exhaustive entry renderers.

Older nodes still return the original page. Older panels on an updated node still get that page too.
This is negotiated per read, not a change to frontend contract 7.

Use the panel below for the default controls. If building your own, the methods on `client.agentCommunication` are:

- `switchOptions(address, turnId)` reads runnable models and an optional suggestion. For a failed turn, pass its
  ID: the failed model is excluded. Without alternatives, offer Continue on the current model.
- `switchModel(address, { from, to, turnId })` checks the model the user saw against the node's current choice.
  Pass `turnId: null` for a change from the header. A switch on a quiet conversation sends nothing. The new
  choice is saved in the application's Settings for that agent or team member, and the application's other
  conversations with it switch too; other Team members keep theirs.
- `continueTurn(address, turnId)` asks the agent to continue, **not** to run a copy of the user's message.
  After a requested switch, proceed only on `SWITCHED`. Reopen and reconnect to follow the new turn.
  Only `ACCEPTED` starts it; if another device claimed it, refresh the page instead of retrying.
  A switch that succeeded stays in effect even if continuation fails.

### A saved runtime or model reaches your conversations

The user can save another runtime, model or model settings for your agent or team in your application's Settings. New conversations start
with them, and the conversations you already have switch to them at once and keep their history
([what a switch does](../autobyteus-server-ts/docs/design/runtime_switch.md)). An agent that is working is stopped and
goes on with the new one: a hidden notice tells it why, and its interrupted turn ends as `TURN_INTERRUPTED` before a new
one begins. Your bindings stay as they are and no `RUN_TERMINATED` reaches your backend, with one exception: when the new
runtime of a single agent does not start, its conversation has ended, like any whose agent stops. You are told
`RUN_TERMINATED`, and the user's next message opens it again, or shows why it cannot start. An open page is told of a
switch by a `TURN_COMPLETED` with no turn (above). You write no code for any of it.

### The chat panel

`@autobyteus/application-frontend-sdk/agent-chat` gives your page a ready-made chat with one conversation:
a round chat button (its label is its name and tooltip), a panel docked on wide pages and a sheet on narrow ones, the stored conversation with earlier pages on scroll, live
text and tool steps, a waiting message while the agent works, and Stop. On a switching-capable conversation,
the header shows the model and lets you change it while idle. The current failed turn offers Continue and
Switch model, with the reset time when known. Earlier cards keep their explanation but lose their actions.
A refused send before a turn starts still offers Try again.
For the panel's language and changing your own texts with `setTexts`, see [Your page in the user's language](#your-page-in-the-users-language).

```ts
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";

const chat = mountAgentChat({
  client,
  agentName: "Lead Radar",
  conversation: {
    address: { bindingId, memberAddress: null },
    describeStep: ({ toolName, arguments: args }) =>
      toolName === "search_web" ? `Searching “${String(args?.query ?? "")}”` : toolName,
  },
});
chat.open();
```

By default a message reopens the binding, connects and sends; give `send` (and `stop`) when your backend owns that, for
example to queue work. With a custom `send`, also supply `conversation.continueTurn({ turnId, from, switchTo })`
to opt in to switching. This callback returns `{ switched, continued }` (use `null` for a step not attempted).
Use your backend's work queue. When `switchTo` is not null, call
`context.agentExecution.switchModel({ address, from, to: switchTo, turnId })` first. Stop on any outcome
other than `SWITCHED`. Reopen, follow the binding and call `context.agentExecution.continueTurn({ address, turnId })`.
Check for these optional capabilities before using them. On older nodes or without the callback for a custom
sender, the panel keeps Try again rather than bypassing the application.

After a turn the panel reads the stored conversation. It also reads once when the live
connection closes, so a turn that finished before the panel connected still appears, including a failure. The
panel does not reconnect automatically. If the connection drops during ongoing work, reload to see later changes.
`setConversation` switches to another binding, and `addNote` shows a line of your own (not stored). The
panel adds one style element; restyle it with the `--agent-chat-*` custom properties.

#### Dictating a message

Inside AutoByteus the chat panel has a microphone left of Send when AutoByteus can dictate (the Voice Input extension is
on for the window's node; on a phone, in the AutoByteus app). The user clicks it, speaks and clicks Stop; the words are
added to the text in that conversation's box for the user to edit and send. Dictation never sends a message. You write no
code for it.

Your page does not get the microphone: its sandbox is unchanged, and `getUserMedia` still fails in it. AutoByteus records
and transcribes, and your page receives only whether dictation is available or busy, the state of its own dictation and
the words. Never audio, device names, voice settings, error details or a node address. AutoByteus shows its own messages
for a denied microphone, no speech or a failed transcription.

- **A dictation starts only** when the user has just clicked or pressed a key, your application is shown and running,
  none of AutoByteus's menus, panels or questions is over it, and no other dictation runs.
- **While the microphone is on** AutoByteus says "Microphone on for <your app>" with Cancel, outside your page.
- **It is discarded, with no words,** when the user cancels, shows another conversation, closes or reduces the chat,
  leaves, reloads or stops your application, or the window changes node. While the microphone is on, also when
  AutoByteus's controls menu, Settings, Agent activity, Stop question, link question or narrow-window navigation opens
  over your page. Once only the transcription runs, opening one of these changes nothing.
- **Drafts.** The panel keeps each conversation's unsent text while the page is open, so words dictated for one
  conversation never appear in another's box. Text written while no conversation is shown goes to the next one, unless
  that one has its own.
- **Standalone** (your page opened as a normal browser page) and on an older AutoByteus, the chat has no microphone.
- **Your own fields** have no dictation; only the chat panel does.

**What an existing application needs**, Lead Radar for example: application SDK 0.6.0 or later, AutoByteus
1.5.20-beta.11 or later, a rebuild of the application and its reinstall. An application that
calls `startApplication` and passes the client it got from startup to `mountAgentChat` needs no source change. (A copy of
that client, or a wrapper around it, gets no microphone.) The manifest and the contract versions do not change. An
application built with an older SDK keeps working without a microphone.

## Delete the runs your application started

`context.agentExecution.delete(bindingId)` deletes one of your application's bindings with its runs. Give the user a
delete for what your application keeps per run (Lead Radar: a search), and call it from there.

- **What goes:** a running binding is stopped first (your backend receives `RUN_TERMINATED` as for `terminate`). Then
  its agent run, or its team run with its members, leaves the run history with its folder, its memory and the ad-hoc
  Tasks it delegated, as when the user deletes a run of their own. The computers its agents created are removed too,
  with no `computerRemoved` event (a computer that cannot be removed rejects the call; the binding stays, and a repeated
  call finishes). Last, the binding itself goes with its event journal,
  so `get`, `list` and `findByLaunchRequestId` no longer return it and it leaves your *Agent activity*.
- **What stays:** your own data. AutoByteus never reads or deletes your database. Delete your rows that refer to the
  binding after the call resolves: a failed delete then leaves both in place, and the user can try again.
- **Order for your application:** `await agentExecution.delete(bindingId)`, stop following the run (your event-stream
  subscriptions), then your rows in one transaction, then tell your page.
- **Idempotent:** the call resolves when your application has no binding with that ID: deleted now, deleted before, never
  existed, or another application's (nothing changes for another application's binding). A repeated call finishes a
  delete that failed part-way.
- **Refusals:** the call rejects with an `Error` whose message says why the run could not be deleted (it is still
  stopping, a run it delegated to is still working, a storage failure). The binding and its runs stay. Show the message.
- **Late events:** an event of the binding may still reach your backend after the call resolves. Ignore events for a
  binding you no longer know.
- **Older AutoByteus:** on an installation without this capability the call fails (`delete` is not a function, or the
  operation is unknown). Name the AutoByteus version your application needs; the
  [versions table](#versions-and-compatibility) gives it for each SDK version.

## Application page isolation

Since autobyteus-39 an application's page runs isolated from the node it is installed on:

- **Opaque origin.** Studio loads the page in an iframe with `sandbox="allow-scripts allow-forms allow-modals"`
  (and `allow="clipboard-write"`), and the node serves every page file, every response of the application's own backend
  routes, and the icon with `Content-Security-Policy: sandbox allow-scripts allow-forms allow-modals`. So the page runs
  with origin `null` also when its URL is opened any other way. Scripts, form submit handlers, `alert`/`confirm`/`prompt`
  and copying to the clipboard on a user action work; popups, top-level navigation and `allow-same-origin` are not granted.
- **No browser storage or cookies.** `localStorage`, `sessionStorage`, IndexedDB and `document.cookie` are unavailable in
  an opaque origin (they throw). Keep state in the application backend (its storage) and read it through the transport.
- **No access to node APIs.** The node refuses the page's requests (`Origin: null`) everywhere except the page's own
  sanctioned endpoints, and those check an unguessable token in the page path. A page cannot call node GraphQL, Studio
  REST or WebSocket routes, owner actions, or another application's backend.
- **Traffic only through the SDK's transport.** The bootstrap `transport` URLs (`backendBaseUrl` and the three WebSocket
  bases) are the page's only node endpoints. They live under the application's page path
  `/application-pages/<applicationId>/<pageToken>`, which changes when the node restarts; never build or store them
  yourself. Relative URLs of the page's own files (`./app.js`, `./styles.css`) keep working.
- **HTML the application renders itself acts as its page.** HTML your backend routes return and `srcdoc` frames your page
  creates inherit the page's URL, and with it its access. Treat untrusted HTML you show as you would in any web page.

Already-built applications need no change: the wire contract (v4 hints, ready/bootstrap, payload shape) is unchanged.
The page has no microphone either; dictation in the chat panel happens in AutoByteus ([Dictating a message](#dictating-a-message)).

## Links to outside sites

Since autobyteus-749 an application can open web pages in the user's browser, although its page may not open a window
itself (the sandbox above is unchanged). AutoByteus opens them for it:

- **Plain links work.** With the frontend SDK's startup (`startApplication`) the page hands every click on an outside
  `http(s)` link to AutoByteus: `<a href="https://…">` with or without `target="_blank"`, a middle click, a link inside a
  shadow root and an SVG `<a>`. Links under your page's own path (its other files and pages) stay in the page. The SDK
  leaves alone a link with `download`, a non-web link (`mailto:`) and a click your own handler already
  `preventDefault()`ed.
- **From code**, call `context.openExternalLink(url)` from the startup context, in the handler of the user's click or
  key press. `url` is absolute or relative to the page.
- **The user decides.** Before a link opens, AutoByteus asks: "Open link?" with your application's name and the full
  address. The user can tick "Don't ask again for <your app>"; the application's Settings has a **Links** section with
  "Ask before opening" to turn asking back on.
- **What never opens** (silently; your page gets no answer): a request without a recent click or key press by the user in
  AutoByteus's window (a timer, a page load, a loop); a second link on the same click; a scheme other than `http`/`https`;
  an address of AutoByteus or its node; a request while one of AutoByteus's menus, panels or dialogs is open or the box
  already asks; a request within 3 s after the user cancelled one, and for the rest of the visit after two cancels in a
  row. Don't retry: ask once per user action.
- **Forms** that post to another site are not supported.
- **Standalone** (your page opened as a normal browser page), links open as in any page, and `openExternalLink` uses
  `window.open(url, "_blank", "noopener,noreferrer")`.
- **Versions.** Opening links needs SDK 0.1.2 or later and AutoByteus 1.5.15-beta.14 or later. An application built with
  an older SDK keeps working: its outside links stay blocked by the sandbox, as before. An application built with SDK
  0.1.2 on an older AutoByteus: plain outside links do nothing (the older host ignores the request), so say which
  AutoByteus version your application needs.

## Name and description in other languages

AutoByteus shows your application's `name` and `description` on its own screens: the Applications page, the
application's page, the sidebar, the run list, the phone and others. Give them in other languages in `application.json`,
under the optional top-level key `translations` (manifest version `5` is unchanged):

```json
"name": "Garden Planner",
"description": "Plan your beds.",
"translations": { "zh-CN": { "name": "花园规划", "description": "规划你的花圃。" } }
```

- Each key is a language tag in its canonical form (`zh-CN`, `fr`; not `zh-cn` or `zh_CN`). Each language has a `name`, a
  `description` or both, each a non-empty text, and no other key. Absent, `null` or `{}` means none. Anything else is
  refused by `validate` and `pack`, and by AutoByteus at import, naming the language and the field.
- Your top-level `name` and `description` stay as they are. They are shown in every language you give no text for,
  English included, and a language that gives only one of the two shows the other from there.
- AutoByteus shows the texts of the language it is set to, and changes them at once when the user switches it. Today it
  is in English and Chinese, and its Chinese is exactly `zh-CN`: `zh` or `zh-Hans` passes the check and is not shown. A
  language AutoByteus does not offer is accepted and not shown.
- Lists of applications are sorted by the name shown.
- `release` copies `translations` into the listing entry it prints, so the card is translated before the install too.

**Your page is not translated by this.** Its texts are its own, and the application name it gets when it starts is
`name` from `application.json`, whatever AutoByteus's language is. See [Your page in the user's language](#your-page-in-the-users-language).

**Versions.** `translations` needs Application SDK 0.10.0 or later and AutoByteus 1.5.22-beta.6 or later. An older
AutoByteus refuses a package that declares the key (`contains unsupported key 'translations'`), and so do `validate` and
`pack` of an older devkit. Declare it only when the AutoByteus you require has it. Without the key nothing changes.

## Your page in the user's language

Read `language.current()` in `onBootstrapped` before drawing your first screen. It gives you the language AutoByteus
is showing, on desktop and phone: `en` for English or `zh-CN` for Simplified Chinese today. Supply your own texts and
choose a default for tags you do not support.

Your application owns its language. AutoByteus sends a suggestion: you decide which languages to support and
which one to show. Your application's own language setting can take precedence.

To follow switches in Settings, subscribe with `language.onChange`:

```ts
import { startApplication } from '@autobyteus/application-frontend-sdk'

startApplication({
  rootElement: document.getElementById('app'),
  onBootstrapped: ({ rootElement, language }) => {
    const heading = document.createElement('h1')
    rootElement.replaceChildren(heading)
    const show = (tag: string) => {
      const chinese = tag === 'zh-CN' || tag === 'zh'
      document.documentElement.lang = chinese ? 'zh-CN' : 'en'
      heading.textContent = chinese ? '你的花圃' : 'Your beds'
    }
    show(language.current())
    language.onChange(show)
  },
})
```

AutoByteus tells an open page about each switch, even while the page is hidden. It does not reload the page.
Update the text in place so the user keeps any work in progress. `onChange` returns a function you can call to
stop listening. Disposing the startup handle stops all listeners.

- **Standalone** (`autobyteus-app dev` or `start`): you get the browser's language at startup, with no switch
  notifications. A browser can give you tags such as `en-US` or `zh`. When there is no exact match, you can try the
  part before the hyphen if the same texts suit those variants.
- **Ready-made parts.** Rebuild your page with the updated frontend SDK. Its startup screen uses the browser's
  language until AutoByteus supplies one, then uses that language for the next screen, including a failure. The
  chat and computer viewer follow the language of the client you got at startup, including switches, without losing
  a draft or reconnecting. They show Simplified Chinese for `zh`, `zh-CN`, `zh-SG`, `zh-Hans` and tags starting with
  `zh-Hans-` (case insensitive), English otherwise.
- **Your own setting.** Pass a `language` option to `mountAgentChat` and `mountComputerViewer` to follow your setting
  instead. Give it the same two functions as the startup language: `current()` returns the tag; `onChange(listener)`
  tells the listener each new tag and returns a function to stop listening. If your page supports only one language,
  give both parts that fixed language, for example `language: { current: () => 'en', onChange: () => () => {} }`.
- **Your chat texts.** When your language changes, update the chat in place, for example
  `chat.setTexts({ agentName: '向导', placeholder: '想种什么？', suggestions: ['开始播种'] })`. You can also set
  `launcherLabel`, `emptyTitle` and `emptyText`. Omit a key to keep it. Pass `undefined` to restore the default
  (except for `agentName`, which keeps its value). Use `chat.setSubtitle(text)` for the subtitle.
  The chat asks `describeStep` and `describeError` again each time it draws. Have them just compute words in the
  current language. The SDK may now pass a Chinese `message` to `describeError` for errors it writes itself.
  Even if these are your only custom words, call `chat.setTexts({})` after updating them: your
  listener may run after the chat's. Notes already added with `addNote` keep their words.
- **What stays separate.** Messages, runtime and model names, and reasons sent by the node stay as sent. The chat
  translates its own connection errors; you supply the words for errors from your own backend calls. Your backend
  and agents do not receive the language automatically. If a call needs it, pass `language.current()` with that call.
- **Versions.** Frontend SDK 0.11.0 adds `language` to the startup context. AutoByteus 1.5.22-beta.8 is the first
  host to send its language. A page built with an earlier SDK still works without `language`; rebuild to receive it.
  On an older host that sends no language, the rebuilt page gets the browser's tag, just as it does standalone.

## Required extensions

An application can say which AutoByteus extensions it needs (autobyteus-72), so the user hears it before a feature
fails. Declare their ids in `application.json`, under the optional top-level key `requiredExtensions` (manifest version
`5` is unchanged):

```json
"requiredExtensions": ["computer-engine"]
```

Each entry is an extension's `id` in AutoByteus's catalog (Settings → Extensions): a non-empty text, each once. Absent
or `null` means none. Anything else is refused by `validate` and `pack`, and by AutoByteus at import, naming the field.

**What the user sees.** While a required extension is not ready, AutoByteus shows a notice naming it first on your
application's page before entry, in its Settings panel and on the phone's settings screen, with a way to Settings →
Extensions (on the phone, the words only). It informs and nothing else: entering, launching and updating your
application never depend on it, and AutoByteus installs nothing by itself.

**What your page can ask.** `await applicationClient.requiredExtensions.list()` returns
`ApplicationRequiredExtension[]` in your declared order, `{ id, name, nameTranslations, state }`, and `[]` when you
declare none:

| `state` | Meaning |
| --- | --- |
| `ready` | Installed, turned on and ready |
| `notInstalled` | Not installed on the node |
| `off` | Installed and turned off |
| `notReady` | Installing, updating, failed, or turned on and not ready (as the extension itself reports) |
| `needsNewerAutoByteus` | A newer AutoByteus offers it |
| `notAvailable` | Not offered to this node (its platform, a container, or an id the catalog does not list) |

Read it when the part that needs the extension is used, not once when your page starts: an open page stays while the
user installs it in Settings. On a standalone host every one is `notAvailable`, with the id as its `name`. The call
rejects with an `Error` ("The required extensions could not be read.") when the list cannot be read, so decide what your
page does without it. The sample [`applications/computer-desk`](../applications/computer-desk) declares
`computer-engine` and reads the list when the user sends a question to its agent.

**Versions.** An AutoByteus without this feature refuses a package that declares the key
(`contains unsupported key 'requiredExtensions'`), and an older SDK has no `requiredExtensions.list()`. Declare it only
when the AutoByteus you require has it.

## Computers

Since autobyteus-752 an application can use the computers its agents create (autobyteus-739: a Linux desktop with
Chromium in its own container on the user's machine), show their screens in its page, and hear when they become ready
or are removed. The sample [`applications/computer-desk`](../applications/computer-desk) does all of it in one small
page and backend. Unlike the other two samples it is AGPL-3.0-only ([`LICENSING.md`](../LICENSING.md)).

- **Say what it needs.** Declare `"requiredExtensions": ["computer-engine"]` ([Required extensions](#required-extensions)),
  so AutoByteus says on your application's page when the engine is missing or off; an agent has no computer tools then.
- **The agent creates them.** Tick the Computer Engine for an agent of your application in its `agent-config.json`:
  `"extensionIds": ["computer-engine"]`. That gives it the computer tools (`create_computer`, `list_computers`,
  `run_in_computer`, `stop_computer`, `destroy_computer`) and the skill `autobyteus-computers`, from Computer Engine
  2.0.0 on. It is the one extension whose tools and skills your application's agents get, your own agents and the
  user's alike. The tool names no longer go in `toolNames`: an agent of your application that still names them there
  does not start (`tool 'create_computer' is not registered`). An application cannot create a computer itself; its
  agents do, with the same tools, limits and refusals as any agent. They create only temporary computers:
  `create_computer` with a `name` (a computer that stays in the user's list) refuses `COMPUTER_NOT_YOURS`, as does any
  use or stop (`stop_computer`) of the user's computers.
- **An application's computers** are the computers created by the runs it owns: its bindings' runs and, for a team,
  every member's run, for as long as they exist. A computer of the user's own run is never yours, and another
  application's never is.
- **The page lists them**: `await applicationClient.computers.list()` returns `ApplicationComputer[]`, oldest first:
  `{ computerId, state: "starting" | "ready", kind: "plain" | "autobyteus", agentRunId, bindingId }`. `kind:
  "autobyteus"` is a computer with AutoByteus (its own node). `agentRunId` is the run that created it (for a team, the
  member's run: find the member with `applicationMemberOfRun(binding, agentRunId)`). A computer being removed is not
  listed.
- **The page shows a computer** with the computer viewer, the separate entry
  `@autobyteus/application-frontend-sdk/computer-viewer`: the computer's screen with its state ("View only" or "You have
  control"), **Take over** / **Give back**, **Maximize**, and what is said when the screen ends, with **Try again** where
  that can help. For the controls' language, see [Your page in the user's language](#your-page-in-the-users-language).
  Your page keeps no mode, control buttons or screen messages of its own:

  ```ts
  import { mountComputerViewer } from "@autobyteus/application-frontend-sdk/computer-viewer";

  const viewer = mountComputerViewer({ client: applicationClient, element, computerId: computer.computerId });
  doneButton.addEventListener("click", () => { viewer.giveBack(); /* then answer the agent */ });
  viewer.dispose(); // when the user leaves this part of your page, or before you show another computer
  ```

  - Show a `ready` computer. The viewer is put into `element` and opens in View only; after Take over the user types and
    points on the computer, which keeps it in use.
  - `giveBack()` gives the computer back when the user took it over with the viewer; otherwise nothing happens. Call it
    when a button of your own ends the user's turn.
  - The viewer is as wide as `element` and shows the screen 16:9. Give `element` a height and the viewer never grows past
    it.
  - Maximize fills your application's page. In View only, Escape brings the viewer back; in control, Escape goes to the
    computer.
  - Its colours and corners come from your CSS: `--computer-viewer-accent` (#2563eb), `--computer-viewer-surface`
    (#fff), `--computer-viewer-subtle` (#f1f5f9), `--computer-viewer-border` (#e2e8f0), `--computer-viewer-text`
    (#0f172a), `--computer-viewer-muted` (#64748b) and `--computer-viewer-radius` (10px). The font is your page's.
  - It loads the screen library (noVNC) when a viewer is first mounted, so an application whose bundler splits code does
    not load it before that.
- **For controls of your own**, show the bare screen with the entry
  `@autobyteus/application-frontend-sdk/computer-screen` (it bundles noVNC, so import it only where you show a screen):

  ```ts
  import { showComputerScreen } from "@autobyteus/application-frontend-sdk/computer-screen";

  const screen = showComputerScreen(applicationClient, element, computer.computerId, { mode: "view" });
  screen.setMode("control"); // "view" watches; "control" also types and points, which keeps the computer in use
  screen.onModeChanged((mode) => { /* keep your View/Control switch in step */ });
  screen.onEnded((reason) => { /* "removed" | "not-available" | "too-many-screens" | "connection-failed" */ });
  screen.close(); // your own close does not call onEnded
  ```

  Show a `ready` computer. `not-available`: AutoByteus will not show it (not ready, removed, or not your application's)
  and this screen never showed it. `removed`: it was removed, also when AutoByteus refuses a computer this screen had
  shown, since a computer only goes from ready to removed (on a phone the screen counts as having shown it once
  AutoByteus's viewer of it closed). `too-many-screens`:
  AutoByteus shows 4 screens at a time, Studio's own included. `connection-failed`: anything else, also an AutoByteus
  without computers for applications. A mode switch reconnects.
- **On a paired phone** the page's picture is too small to work in, so AutoByteus shows the computer in its own viewer,
  which zooms, types and pastes. It opens over your page on **Take over** and **Maximize** of the computer viewer, on
  `setMode("control")` of a bare screen, and on a tap on the picture. When the user leaves it, the picture is back in your
  element in View only. While your page is hidden the picture is closed and comes back in View only.
  - With the computer viewer you write nothing for this. Control that the user takes inside AutoByteus's own viewer (one
    opened in View only by Maximize or a tap) is not reported to your page, and `giveBack()` does not end it: it ends
    when the user leaves that viewer.
  - With a bare screen, its mode is what AutoByteus's viewer was opened with: follow `onModeChanged` (a mode you asked for
    yourself is reported too, when it changes) rather than assuming the mode you set. Put the screen in an element with a
    height and width of its own: on the phone the SDK places its picture in a box filling it.
- **The backend** has `context.computers.list()` (the same list) and `context.computers.remove(computerId)`, which
  removes one of your computers (`COMPUTER_NOT_FOUND` for an unknown one or another's). Its agent then gets
  `COMPUTER_NOT_FOUND` from the computer tools; a `create_computer` still starting ends with
  `COMPUTER_REMOVED_WHILE_STARTING`.
- **Events.** The backend's `eventHandlers.computerReady` and `eventHandlers.computerRemoved` receive the families
  `COMPUTER_READY` (`payload: { computerId, kind }`) and `COMPUTER_REMOVED` (`payload: { computerId, kind, reason }`), with
  the owning `binding` and `producer: { agentRunId, displayName }` (for a team the member's name). `reason` is
  `destroyed_by_agent`, `idle`, `removed_by_application`, `application_stopped`, `node_restarted` or
  `computer_engine_stopped` (the user turned off, updated or removed the Computer Engine). Delivery is at
  least once, like every execution event: deduplicate by `event.eventId`. Only a computer that was ready is reported:
  a computer removed while it started gives no event. After a crash of AutoByteus, a `COMPUTER_REMOVED`
  (`node_restarted`) may name a computer whose `COMPUTER_READY` your backend never received, and a computer that was being
  removed at that moment gives no `COMPUTER_REMOVED`. Events alone are therefore not your list: after your backend starts,
  compare what it stored with `context.computers.list()`. Without these handlers the events are acknowledged and
  dropped, so an application that does not use computers is not affected.
- **Stop and removal.** When the user stops your application its computers are removed (`application_stopped`,
  delivered to your backend when the application runs again); when its package is removed they are removed without an
  event, and so are a run's computers when you [delete the run](#delete-the-runs-your-application-started).
- **Limits** are AutoByteus's: 4 computers and 4 screens at a time on a node, shared by every agent and application.
  A computer unused for 30 minutes is removed (`idle`); a screen in `control` mode counts as use, one in `view` does
  not.
- **Studio only.** A standalone host has no computers: the page's `list()` and the backend's `list()` and `remove()`
  throw `ApplicationComputersError` with code `COMPUTERS_NEED_STUDIO`, and its agents get no computer tools (it has no
  extensions). Develop a computer application with `pnpm dev:studio`.
- **Errors.** The page's `list()` throws `ApplicationComputersError` with `COMPUTERS_NEED_STUDIO` (standalone) or
  `COMPUTERS_UNAVAILABLE` (an AutoByteus without computers for applications, one that cannot be reached, or a refusal).
- **Trust.** A computer runs what the agent runs; the user can watch and take control of its screen in Studio's
  Computers tab and in your page. Treat what an agent reads on a web page as untrusted input, as everywhere.
- **Phone versions.** The phone's viewer and `onModeChanged` need SDK 0.8.0 or later and AutoByteus 1.5.22-beta.3 or
  later. A page built with an earlier SDK shows the picture in itself on the phone too.
- **Versions.** The computer viewer needs SDK 0.9.0 or later. Computers need SDK 0.1.4 or later and AutoByteus 1.5.16-beta.3 or later
  ([table above](#versions-and-compatibility)). An application built with an older SDK is not affected. A page built with
  the new SDK on an older AutoByteus gets `COMPUTERS_UNAVAILABLE` from `list()` and `connection-failed` from a screen, and an older
  backend host does not offer `context.computers`: say which AutoByteus version your application needs.

## Runtime skill access

Application-authored run launches use the same configured-skill boundary as the
native AutoByteus UI. Agents and team members can use the skills listed on their
definition; an agent with no configured skills exposes no AutoByteus-managed
skills by default. The SDK launch contract carries no skill setting: there is
no launch-time way to widen or suppress skills. Configure the skills an agent
may use on its agent definition instead.

## Trust and safety boundary

Where an application came from decides what AutoByteus has checked. From the signed listing: the list is signed by AutoByteus and the package's SHA-256 must equal the entry's. From a file: nothing about its origin; the owner is warned, and installing is an owner action. Either way the package checks of the next paragraph run, and installing, updating or removing an application is allowed only to the node's owner.

AutoByteus user import of a generated package is prebuilt-only: import validation reads files and does not run app-owned `npm install`, build scripts, or package lifecycle scripts. This is not a sandbox guarantee. Application backend code is still executed later by the existing application worker runtime when the user launches the application.
