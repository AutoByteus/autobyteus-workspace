# @autobyteus/application-devkit

Developer tooling for building custom AutoByteus application packages.

## Prerequisites

- Node.js 22 or later.
- An AutoByteus installation for the commands that run the AutoByteus engine: `validate` (its standalone check), `dev` (standalone), `start` and `config`. Install the desktop app from the [AutoByteus releases](https://github.com/AutoByteus/autobyteus-workspace/releases), or point the devkit at one (below). `pack` and `validate --target package` need none; `dev --host studio` needs a running AutoByteus.
- When the engine is a built `autobyteus-server-ts` folder, it runs on your own Node: use Node.js ≥ 22.16 for it. From 22.16 an application's storage databases wait up to 5 s for another process's lock; earlier 22.x releases ignore that wait, so a running host and `config` would refuse each other's writes as busy. An installed AutoByteus brings its own runtime.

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

The generated source project uses editable `src/frontend` and `src/backend` inputs. Generated runnable package output is written under `dist/importable-package/applications/<app-id>/` with the existing AutoByteus runtime `ui/` and `backend/` folders. Install `dist/importable-package` in AutoByteus (Applications page → Install from file or folder → From a folder).

## Commands

- `autobyteus-app create <dir> --id <local-id> --name <name>` creates the canonical starter.
  Local application ids must start with a letter or number and contain only letters, numbers, underscores, or hyphens.
- `autobyteus-app pack [--project-root <path>] [--out <path>]` builds `dist/importable-package`. It needs no AutoByteus installation.
- `autobyteus-app validate [--package-root <path>] [--target package|standalone] [--autobyteus <path>]` checks a generated package root before distribution: the devkit's checks, then (standalone enabled, or `--target standalone`) the engine's standalone check in your AutoByteus installation. `--target package` runs only the devkit's checks.
- `autobyteus-app dev [--host standalone|studio] [--autobyteus <path>] [options]` watches and repacks through the real package owner. Standalone is the default; Studio uses its public local-package import/reload API.
- `autobyteus-app start [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--host <bind-host>] [--port <n>] [--public-base-url <origin>] [--autobyteus <path>]` validates and runs an existing build without packing it.

- `autobyteus-app config <list | set <key> <value> | set-secret <key> | clear <key>> [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--dev] [--autobyteus <path>]` lists and changes a standalone application's configuration (see below).

`dev`, `dev --host studio`, and `start` all use real runtime hosts. Mock bootstrap and backend behavior are test fixtures only and are never selected as a command fallback.

## The AutoByteus installation

`validate` (standalone check), `dev` (standalone), `start` and `config` run the engine of an AutoByteus installation, in a separate process; the devkit contains no AutoByteus server code. They find the installation from `--autobyteus <path>`, then the `AUTOBYTEUS_INSTALLATION` environment variable, then the desktop app's standard location (macOS `/Applications/AutoByteus.app` or `~/Applications/AutoByteus.app`; Windows `%LOCALAPPDATA%\Programs\AutoByteus`). `<path>` is an installed app, an extracted Linux AppImage folder (`<file>.AppImage --appimage-extract`, then `squashfs-root`), or a built `autobyteus-server-ts` folder.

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
  names the data dir's database (which holds the vault), and the vault is `AUTOBYTEUS_TEST_VAULT` from the environment,
  else from the data dir's `.env`. A shell and a host started with a different `APP_ENV` or `AUTOBYTEUS_TEST_VAULT` use
  different vaults. A test vault is read-only: `set-secret` is refused there.
- `set` types the value by the kind the field declares in the package (number, `true`/`false`, a comma-separated
  multi-choice); anything else is sent as text, and the engine's validator decides.
- stdout carries only the command's lines; the engine's own lines (its announcement, data dir, migrations, vault) go to
  stderr.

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
