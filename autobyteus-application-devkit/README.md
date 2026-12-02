# @autobyteus/application-devkit

Developer tooling for building custom AutoByteus application packages.

## Prerequisites

- Node.js 22 or later.
- An AutoByteus installation for the commands that run the AutoByteus engine: `validate` (its standalone check), `dev` (standalone) and `start`. Install the desktop app from the [AutoByteus releases](https://github.com/AutoByteus/autobyteus-workspace/releases), or point the devkit at one (below). `pack` and `validate --target package` need none; `dev --host studio` needs a running AutoByteus.

## Quickstart

```bash
pnpm dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name "My App"
cd my-app
pnpm install
pnpm build      # pack: no AutoByteus installation needed
pnpm validate   # runs the engine check in your AutoByteus installation
pnpm dev        # standalone host in your AutoByteus installation's engine
```

With npm: `npx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name "My App"`, then `npm install` and `npm run build`.

`pnpm dev` opens the application in a Chrome or Edge window that it controls. On a machine without Chrome or Edge (a server, a container, a CI job), run `pnpm dev --no-open` (npm: `npm run dev -- --no-open`): it starts the same host, prints the URL and keeps running until Ctrl-C. A literal `pnpm dev` there starts the host and then exits with code 1. Set `AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE` to use a Chrome or Edge in a non-standard place.

The starter has a `.gitignore` and a `pnpm-workspace.yaml` that approves esbuild's install script; pnpm 11 and later fail `pnpm install` without that approval (pnpm 10 only warns). Keep the file; npm ignores it.

The generated source project uses editable `src/frontend` and `src/backend` inputs. Generated runnable package output is written under `dist/importable-package/applications/<app-id>/` with the existing AutoByteus runtime `ui/` and `backend/` folders. Import `dist/importable-package` into AutoByteus (Settings → Application Packages → Import Package).

## Commands

- `autobyteus-app create <dir> --id <local-id> --name <name>` creates the canonical starter.
  Local application ids must start with a letter or number and contain only letters, numbers, underscores, or hyphens.
- `autobyteus-app pack [--project-root <path>] [--out <path>]` builds `dist/importable-package`. It needs no AutoByteus installation.
- `autobyteus-app validate [--package-root <path>] [--target package|standalone] [--autobyteus <path>]` checks a generated package root before distribution: the devkit's checks, then (standalone enabled, or `--target standalone`) the engine's standalone check in your AutoByteus installation. `--target package` runs only the devkit's checks.
- `autobyteus-app dev [--host standalone|studio] [--autobyteus <path>] [options]` watches and repacks through the real package owner. Standalone is the default; Studio uses its public local-package import/reload API.
- `autobyteus-app start [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--host <bind-host>] [--port <n>] [--public-base-url <origin>] [--autobyteus <path>]` validates and runs an existing build without packing it.

`dev`, `dev --host studio`, and `start` all use real runtime hosts. Mock bootstrap and backend behavior are test fixtures only and are never selected as a command fallback.

## The AutoByteus installation

`validate` (standalone check), `dev` (standalone) and `start` run the engine of an AutoByteus installation, in a separate process; the devkit contains no AutoByteus server code. They find the installation from `--autobyteus <path>`, then the `AUTOBYTEUS_INSTALLATION` environment variable, then the desktop app's standard location (macOS `/Applications/AutoByteus.app` or `~/Applications/AutoByteus.app`; Windows `%LOCALAPPDATA%\Programs\AutoByteus`). `<path>` is an installed app, an extracted Linux AppImage folder (`<file>.AppImage --appimage-extract`, then `squashfs-root`), or a built `autobyteus-server-ts` folder.

Each of these commands prints the installation and its AutoByteus version. Each devkit version records the oldest AutoByteus it works with; an older installation is refused before any engine work, with a message that says to update AutoByteus.

The devkit owns project build, validation, watch, and the engine process's lifetime (Ctrl-C stops the host; none is left running); the AutoByteus server owns the standalone host itself. The full journey, a version compatibility table and a CI recipe (in GitHub Actions the `gh release download` step needs `GH_TOKEN: ${{ github.token }}` in its `env`) are in [Custom Application Development](https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/custom-application-development.md).

## Atomic package publication

`pack` and both `dev` host modes assemble and validate a package in a uniquely
named staging directory before publishing it by rename. Generated metadata,
including the package README, names the final canonical package root rather than
the temporary staging root. Failed assembly or validation preserves the
previous package; successful publication removes staging/previous scratch
directories. Hosts treat the published package as immutable input.

## Safety boundary

User import of `dist/importable-package` remains prebuilt-only: AutoByteus validates package files and does not run app install/build/lifecycle scripts during import. Backend code from the package is still executed when the application launches in the existing worker runtime; this devkit is not an arbitrary-code sandbox.

See the [Custom Application Development guide](https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/custom-application-development.md) for the full external developer journey.
