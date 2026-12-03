# @autobyteus/application-devkit

Developer tooling for building custom AutoByteus application packages.

## Requirements

- Node.js ≥ 22.16 for `autobyteus-app start`, `dev` and `config`: from 22.16 an application's storage databases wait up
  to 5 s for another process's lock (earlier 22.x releases ignore that wait, and the host and `config` would refuse each
  other's writes as busy).

## Quickstart

```bash
pnpm dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name "My App"
cd my-app
pnpm install
pnpm build
pnpm validate
pnpm dev
```

The generated source project uses editable `src/frontend` and `src/backend` inputs. Generated runnable package output is written under `dist/importable-package/applications/<app-id>/` with the existing AutoByteus runtime `ui/` and `backend/` folders.

## Commands

- `autobyteus-app create <dir> --id <local-id> --name <name>` creates the canonical Milestone 1 starter.
  Local application ids must start with a letter or number and contain only letters, numbers, underscores, or hyphens.
- `autobyteus-app pack [--project-root <path>] [--out <path>]` builds `dist/importable-package`.
- `autobyteus-app validate [--package-root <path>]` checks a generated package root before distribution.
- `autobyteus-app dev [--host standalone|studio] [options]` watches and repacks through the real package owner. Standalone is the default; Studio uses its public local-package import/reload API.
- `autobyteus-app start [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--host <bind-host>] [--port <n>] [--public-base-url <origin>]` validates and runs an existing build without packing it.

- `autobyteus-app config <list | set <key> <value> | set-secret <key> | clear <key>> [--project-root <path>] [--package-root <path>] [--data-dir <path>] [--dev]` lists and changes a standalone application's configuration (see below).

`dev`, `dev --host studio`, and `start` all use real runtime hosts. Mock bootstrap and backend behavior are test fixtures only and are never selected as a command fallback.

The server package owns `startStandaloneApplicationHost` and its
`buildStandaloneApplicationServer` assembly boundary. The devkit owns project
build, validation, watch, and host-process orchestration; it does not construct
the server's `ApplicationPlatformRuntime` or start agent/team runs itself.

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
- The command opens the same vault as a host of that data dir started in the same environment: `AUTOBYTEUS_TEST_VAULT`
  from the environment, else from the data dir's `.env`. A shell and a host started with different
  `AUTOBYTEUS_TEST_VAULT` values use different vaults. A test vault is read-only: `set-secret` is refused there.
- stdout carries only the command's lines; the server's own lines (data dir, migrations, vault) go to stderr.

## Atomic package publication

`pack` and both `dev` host modes assemble and validate a package in a uniquely
named staging directory before publishing it by rename. Generated metadata,
including the package README, names the final canonical package root rather than
the temporary staging root. Failed assembly or validation preserves the
previous package; successful publication removes staging/previous scratch
directories. Hosts treat the published package as immutable input.

## Safety boundary

User import of `dist/importable-package` remains prebuilt-only: AutoByteus validates package files and does not run app install/build/lifecycle scripts during import. Backend code from the package is still executed when the application launches in the existing worker runtime; this devkit is not an arbitrary-code sandbox.

See `../docs/custom-application-development.md` for the full external developer journey.
