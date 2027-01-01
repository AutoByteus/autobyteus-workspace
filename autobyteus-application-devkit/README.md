# @autobyteus/application-devkit

Developer tooling for building custom AutoByteus application packages.

## Prerequisites

- Node.js 22.12 or later.
- An AutoByteus installation for the commands that run the AutoByteus engine: `validate` (its standalone check), `dev` (standalone), `start` and `config`. Install the desktop app from the [AutoByteus releases](https://github.com/AutoByteus/autobyteus-workspace/releases), or point the devkit at one (below). `typecheck`, `pack`, `release` and `validate --target package` need none; `dev --host studio` needs a running AutoByteus.
- When the engine is a built `autobyteus-server-ts` folder, it runs on your own Node: use Node.js ≥ 22.16 for it. From 22.16 an application's storage databases wait up to 5 s for another process's lock; earlier 22.x releases ignore that wait, so a running host and `config` would refuse each other's writes as busy. An installed AutoByteus brings its own runtime.

## Quickstart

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

## Install from the terminal

`npm run install:app` runs `autobyteus-app install`: it checks types, builds the project and
asks the running AutoByteus on this computer to link the built folder. It needs no address,
password or access code. Run it from the same computer account as AutoByteus. For another
local data folder, use `npm run install:app -- --autobyteus-data <folder>`.

Run it again to reload that folder, keeping the application's data. This stops running
work and closes the application; open it again on **Applications**. `npm run dev:studio`
(`autobyteus-app dev --host studio`) does this at startup and after each saved change.
It accepts the same data-folder option. Ctrl-C stops watching, not the installation.
A failed build leaves the last one in place. If AutoByteus takes a build but cannot use it,
correct the reported problem and install again. The folder itself is linked, so keep it in place.

For an older AutoByteus, update it or install the folder on **Applications → Install from file
or folder**. For Docker, another computer or Windows, run `npm run release` and install the
resulting file there instead.

`pnpm dev` opens the application in a Chrome or Edge window that it controls. On a machine without Chrome or Edge (a server, a container, a CI job), run `pnpm dev --no-open` (npm: `npm run dev -- --no-open`): it starts the same host, prints the URL and keeps running until Ctrl-C. A literal `pnpm dev` there starts the host and then exits with code 1. Set `AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE` to use a Chrome or Edge in a non-standard place.

The template has a `.gitignore` and a `pnpm-workspace.yaml` that approves esbuild's install script; pnpm 11 and later fail `pnpm install` without that approval (pnpm 10 only warns). Keep the file; npm ignores it.

The devkit config is `autobyteus-app.config.ts` (the template's) or `autobyteus-app.config.mjs`; a project with both is refused.

The generated source project uses editable `src/frontend` and `src/backend` inputs. Generated runnable package output is written under `dist/importable-package/applications/<app-id>/` with the existing AutoByteus runtime `ui/` and `backend/` folders. Install `dist/importable-package` in AutoByteus (Applications page → Install from file or folder, with the folder's absolute path).

## Commands

- `autobyteus-app create <dir> [--template react|vue] [--id <id>] [--name <name>]` creates a project.
  Local application ids must start with a letter or number and contain only letters, numbers, underscores, or hyphens.
- `autobyteus-app typecheck [--project-root <path>]` refreshes the application declarations (`.autobyteus/types/application-declarations.d.ts`, from `application.json`'s `agentTools` and `configurationFields`), then runs the project's own TypeScript, `tsc -b`, over its `tsconfig.json`. Errors name the file and line; any error exits 1. It refuses a project without a `tsconfig.json` or without TypeScript installed.
- `autobyteus-app pack [--project-root <path>] [--out <path>] [--source-maps]` type-checks the project as `typecheck` does when it has a `tsconfig.json` (a project without one packs as before), then builds `dist/importable-package`. A package carries no source maps unless `--source-maps` is given (inline maps; they expose your source). It needs no AutoByteus installation.
- `autobyteus-app release [--project-root <path>]` writes the application package file to share, `dist/<app-id>-<version>.tar.gz` (version from `package.json`, which must be `x.y.z`): it type-checks, packs without source maps, archives the package in the layout AutoByteus installs (one `applications/<app-id>/` folder, files and folders only, at most 100 MiB), and prints the file's sha256 and a listing entry with the manifest's `translations`, when it has some, and `<publisher>` and `packageUrl` to fill in. A refused release (a version that is not `x.y.z`, a type error, a failed check) leaves no file. It publishes nothing.
- `autobyteus-app validate [--package-root <path>] [--target package|standalone] [--autobyteus <path>]` checks a generated package root before distribution: the devkit's checks, then (standalone enabled, or `--target standalone`) the engine's standalone check in your AutoByteus installation. `--target package` runs only the devkit's checks. Among them `application.json`'s `requiredExtensions` must be extension ids, each once, and its `translations` texts by language tag (`pack` refuses the same).
- `autobyteus-app dev [--host standalone|studio] [--autobyteus <path>] [options]` watches and repacks through the real package owner, with inline source maps. Standalone is the default; Studio asks the local node to install or reload the package. Beside it runs the project's `tsc -b --watch` or `vue-tsc -b --watch` (with a `tsconfig.json`): its output is prefixed `[typecheck]`, and a type error never stops or delays a reload. An `application.json` change refreshes the application declarations. A backend handler's error stack (at the `.ts` lines) is printed in the standalone `dev` and `start` terminal and written to the application's `worker.stderr.log`; in Studio it is in the worker log only. That needs an AutoByteus that reports stacks (the release after devkit 0.2.0); an older one gives the message only.
- `autobyteus-app start [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--host <bind-host>] [--port <n>] [--public-base-url <origin>] [--autobyteus <path>]` validates and runs an existing build without packing it.

- `autobyteus-app config <list | set <key> <value> | set-secret <key> | clear <key>> [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--dev] [--autobyteus <path>]` lists and changes a standalone application's configuration (see below).

`dev`, `dev --host studio`, and `start` all use real runtime hosts. Mock bootstrap and backend behavior are test fixtures only and are never selected as a command fallback.

## Share the application

Set `version` in package.json and run `npm run release`. Send the file in `dist/` directly
or upload it to a public download address. To list it, fill in the publisher and package
URL in the printed entry and open a pull request on
[AutoByteus Applications](https://github.com/AutoByteus/autobyteus-applications).
The list points to your file. The command uploads nothing.

## The AutoByteus installation

`validate` (standalone check), `dev` (standalone), `start` and `config` run the engine of an AutoByteus installation, in a separate process; the devkit contains no AutoByteus server code. They find the installation from `--autobyteus <path>`, then the `AUTOBYTEUS_INSTALLATION` environment variable, then the desktop app's standard location (macOS `/Applications/AutoByteus.app` or `~/Applications/AutoByteus.app`). `<path>` is an installed app, an extracted Linux AppImage folder (`<file>.AppImage --appimage-extract`, then `squashfs-root`), or a built `autobyteus-server-ts` folder.

AutoByteus for Windows has no engine for the devkit: it runs in its own Linux. On Windows the devkit accepts only a built `autobyteus-server-ts` folder; otherwise use an AutoByteus on macOS or Linux.

Each of these commands prints the installation and its AutoByteus version. Each devkit version records the oldest AutoByteus it works with; an older installation is refused before any engine work, with a message that says to update AutoByteus.

The devkit owns project build, validation, watch, and the engine process's lifetime (Ctrl-C stops the host; none is left running); the AutoByteus server owns the standalone host itself. The full journey, a version compatibility table and a CI recipe (in GitHub Actions the `gh release download` step needs `GH_TOKEN: ${{ github.token }}` in its `env`) are in [Custom Application Development](https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/custom-application-development.md).

## Standalone configuration

A standalone host has no setup page: `autobyteus-app config` lists and changes the application's declared
configuration in its standalone data dir, whether or not the host is running.

```bash
autobyteus-app config list                      # every field, its kind and state, then Ready / Not ready
autobyteus-app config set maxLeads 25           # typed by the field's kind; multiChoice: "reddit, hackernews"
autobyteus-app config set-secret tavilyApiKey   # hidden prompt on a terminal; or pipe it: ... < key-file
autobyteus-app config clear greeting            # back to the default (a secret: Not set)
```

- It works on the data dir `start` uses (`.autobyteus/standalone-data`, or `--package-root`/`--data-dir` as you give
  them to `start`), or with `--dev` on the `dev` session's own package and data dir.
- Values are checked against the declarations exactly as Studio checks them; a refused change prints one line per
  field (`<key>: <message>`), exits with code 1 and changes nothing.
- A secret is never an argument: `set-secret` reads it from a hidden prompt, or from piped stdin (one trailing newline
  is dropped). It is stored only in the data dir's vault and never printed. `set` on a secret field is refused.
- A running host reads the new values and secrets on its next read; no restart is needed. When the host is writing at
  the same moment, the command waits for it (up to 5 s); only a data dir locked longer than that prints
  `The standalone data dir is busy; run the command again.` and changes nothing.
- It runs in the AutoByteus engine, like `start` (`--autobyteus <path>`; see "The AutoByteus installation" above). An AutoByteus from before this command
  is refused with `This AutoByteus cannot configure standalone applications. Update AutoByteus.`, before any secret is
  asked for. The secret reaches the engine only over the devkit's private channel to it, never argv or the environment.
- The command opens the same database and vault as a host of that data dir started in the same environment: `APP_ENV`
  names the data dir's database. `AUTOBYTEUS_TEST_VAULT` selects read-only shared provider
  keyrings, not a different store for `set-secret`. Application secrets stay local.
- `set` types the value by the kind the field declares in the package (number, `true`/`false`, a comma-separated
  multi-choice); anything else is sent as text, and the engine's validator decides.
- stdout carries only the command's lines; the engine's own lines (its announcement, data dir, migrations, vault) go to
  stderr.

## Atomic package publication

`install` and both `dev` host modes assemble and validate a package in a uniquely
named staging directory before publishing it by rename. Generated metadata,
including the package README, names the final canonical package root rather than
the temporary staging root. Failed assembly or validation preserves the
previous package; successful publication removes staging/previous scratch
directories. Hosts treat the published package as immutable input.

## Safety boundary

User import of `dist/importable-package` remains prebuilt-only: AutoByteus validates package files and does not run app install/build/lifecycle scripts during import. Backend code from the package is still executed when the application launches in the existing worker runtime; this devkit is not an arbitrary-code sandbox.

See the [Custom Application Development guide](https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/custom-application-development.md) for the full external developer journey.
