# AutoByteus Web Frontend

A modern web application built with Nuxt.js, featuring both web and electron builds.

## CI Build (Tag Trigger)

Desktop CI build setup instructions are documented in:

- `docs/github-actions-tag-build.md`

## Prerequisites

- Node.js (v16 or higher)
- pnpm (via Corepack)
- Git

## Environment Setup

Create a `.env` file in the root directory with the following variables when the frontend should talk to a separately running backend. In local development, Nuxt's Vite proxy uses `BACKEND_NODE_BASE_URL` for `/graphql` and `/rest`, and the WebSocket endpoints default from the same backend base URL.

```env
# Backend node base URL used by the local dev proxy
BACKEND_NODE_BASE_URL=http://localhost:8000

# Optional explicit production endpoint overrides
BACKEND_GRAPHQL_BASE_URL=http://localhost:8000/graphql
BACKEND_REST_BASE_URL=http://localhost:8000/rest
BACKEND_GRAPHQL_WS_ENDPOINT=ws://localhost:8000/graphql
BACKEND_AGENT_WS_ENDPOINT=ws://localhost:8000/ws/agent
BACKEND_TEAM_WS_ENDPOINT=ws://localhost:8000/ws/agent-team
BACKEND_TERMINAL_WS_ENDPOINT=ws://localhost:8000/ws/terminal
BACKEND_FILE_EXPLORER_WS_ENDPOINT=ws://localhost:8000/ws/file-explorer
```

> **Note for Electron App**: A normal Electron launch configures these endpoints
> to the bundled loopback server at `http://127.0.0.1:29695`. An explicit
> packaged E2E launch uses the selected non-default loopback port instead; the
> main process supplies that active endpoint to the renderer. See
> [Packaged Electron E2E Launches](#packaged-electron-e2e-launches).

## Localization

AutoByteus Web now ships with a client-side localization foundation for product UI copy.

- Supported locales: `English (en)` and `Simplified Chinese (zh-CN)`
- User preference modes: `System`, `English`, `简体中文`
- Settings location: `Settings -> Language`
- System resolution source:
  - browser mode uses the browser locale list
  - Electron uses `app.getLocale()` through the preload bridge
- Unsupported system locales fall back to English
- Product UI waits behind a neutral bootstrap gate until localization initialization finishes; if bootstrap fails, the app still releases in English instead of staying stuck on the boot surface

For runtime details and contributor workflow, see:

- `docs/localization.md`

## Token Meter

The workspace **Token** tab shows what the selected agent, with every run it
delegated, used and cost: one row for each runtime and model, and who paid. For a
Team or an Org it adds a table of the members and the total. See
[Token tab](docs/token_meter.md).

It also includes a **TPS** card for the selected exact
agent: the output speed of that run's latest model call, with the model that
call reported. The server times each call itself, so even a turn with a single
call gets a reading; tool time and approval waits are never counted. A reading
is either generation speed (first streamed output → end) or end-to-end call
speed (labelled "incl. time to first token"), depending on what the runtime can
prove. Very short calls are skipped, and TPS is not kept after reload. See
[TPS: what it measures, reading the card and methods per runtime](docs/token_meter.md).

## Server Modes

AutoByteus supports two server operation modes: internal and external.

### Internal Server

The internal server is a bundled backend server that runs within the Electron application. This mode is:

- **Default for desktop applications** (Electron builds)
- On macOS and Linux, completely self-contained with no additional setup required
- Automatically started and managed by the application

On Windows 11 x64 the app carries no server. Its first start sets up AutoByteus's
own WSL Linux, downloaded from the release, which may need Windows's permission
and one restart ([Windows: AutoByteus in its own Linux](docs/electron_packaging.md#windows-autobyteus-in-its-own-linux)).

#### Default Production Data Storage Location

An ordinary internal-server launch stores server data in the following locations:

- **Windows**: `/home/autobyteus/data`, inside the app's WSL Linux (server data of a
  native Windows AutoByteus from before this stays in
  `C:\Users\<username>\.autobyteus\server-data`, unused)
- **macOS**: `~/.autobyteus/server-data`
- **Linux**: `~/.autobyteus/server-data`

These directories contain:

- `db/`: Database files
- `logs/`: Server log files
- `download/`: Downloaded content

Electron/Chromium also keeps its normal product-named `userData` and session
state in the operating system's application-data location. An explicit E2E
launch does not use any of these production paths: its backend, AutoByteus,
Electron, Chromium, registry, local-storage, and session state are descendants
of the caller-selected isolated root documented below.

#### Configuration

No additional configuration is needed for internal server mode. The application automatically:

- Starts the bundled server
- Uses the production embedded base URL `http://127.0.0.1:29695` unless the
  explicit packaged E2E launch profile is selected
- Configures the frontend to connect to that embedded node automatically

#### Phone Access / Remote Access

The desktop app can expose its bundled server to a paired phone/PWA over a LAN, Tailscale/Headscale, company VPN, NetBird, Netmaker, WireGuard, or another private network that already reaches the desktop node. Open **Nodes -> Phone Setup** and press **Show QR code** on the recommended way (the desktop finds and checks the address itself, and turns Phone access on), then scan the generated `/mobile?pairing=...` QR from the phone. See [docs/remote_access.md](docs/remote_access.md). The phone stores a paired mobile session and then uses authenticated REST, GraphQL, WebSocket, and protected-resource transports.

See `docs/remote_access.md` for setup, security, mobile-gating, and packaging details.

### External Server

The external server mode connects to a separately running AutoByteus server. This mode is:

- **Default for web-based development** (browser mode)
- Requires a separately installed and running backend server
- Configured through environment variables

To use external server mode, ensure your `.env` file contains the correct URLs for your server as shown in the Environment Setup section.

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd autobyteus-web
```

2. Install dependencies:

```bash
corepack enable
pnpm install
```

## Development

### Web Development (Browser-based)

Start the development server:

```bash
pnpm dev
```

The application will be available at `http://localhost:3000` in your web browser. Use this command for normal frontend development when you want to work on the web version of the application.

## Building

### Web Build

For deploying the web version:

```bash
pnpm build
pnpm preview  # To preview the build
```

### Desktop Application Build

For Linux, see [protected Ubuntu desktop installation](docs/linux-managed-desktop.md)
for the native toolchain, build-time public key, ordinary launch and repair
steps. For local testing use disposable trust, never a production signing key.

To build the desktop application, use the appropriate command for your operating system:

```bash
# For Linux (host architecture: x64 on x64 hosts, arm64 on arm64 hosts)
pnpm build:electron:linux
# Explicit Linux targets require a matching native Linux host/runner
pnpm build:electron:linux:x64
pnpm build:electron:linux:arm64
# For Windows
pnpm build:electron:windows
# For macOS
pnpm build:electron:mac
```

The built applications will be available in the `electron-dist` directory. Use these commands when you want to create a standalone desktop application for distribution.

#### macOS Build With Logs (No Notarization)

For local macOS builds with verbose electron-builder logs and without notarization/timestamping:

```bash
NO_TIMESTAMP=1 APPLE_TEAM_ID= DEBUG=electron-builder,electron-builder:* DEBUG=app-builder-lib* DEBUG=builder-util* pnpm build:electron:mac
```

### Desktop Application with Integrated Backend

On macOS and Linux the Electron application includes the AutoByteus backend server, which is automatically started when the application launches. The Windows application includes none: `pnpm prepare-server` does nothing there, and the server comes with the release's WSL archive.

#### Preparing the Server

Before building the Electron application with the integrated server:

1. Ensure `autobyteus-server-ts` is available at `../autobyteus-server-ts` (relative to this project)
2. `repository_prisma` is installed from npm via `autobyteus-server-ts` and does not need a local sibling clone
3. The server project owns any additional shared build prerequisites; the web project should only call the server packaging boundary.
4. Run the prepare-server script to copy the server files:

```bash
pnpm prepare-server
```

This script copies the built backend server and its configurations to the `resources/server` directory.

#### Building with Integrated Server

The standard build commands for Electron automatically include the backend server:

```bash
# For Linux with integrated server (host architecture)
pnpm build:electron:linux
# Explicit Linux x64/ARM64 targets require matching native hosts/runners
pnpm build:electron:linux:x64
pnpm build:electron:linux:arm64
# For Windows (no server inside; see above)
pnpm build:electron:windows
# For macOS with integrated server
pnpm build:electron:mac
```

#### Embedded Runtime Contract

With no E2E selector, the Electron application:

1. Starts the bundled backend server on the embedded port `29695`
2. Treats the embedded node as `http://127.0.0.1:29695`
3. Automatically configures the frontend to connect to that stable loopback URL
4. Shows a loading screen until the server is ready

The embedded server retains its existing broad bind policy, but the frontend
and generated local server URLs use loopback so Wi-Fi or LAN-IP changes do not
make the embedded-node URL stale. In explicit E2E mode, the same packaged
artifact starts the backend on the selected non-default port and supplies the
corresponding `http://127.0.0.1:<port>` endpoint to status, registry, HTTP, and
WebSocket consumers. E2E mode also redirects all application-owned mutable
state under its isolated root and suppresses updater activity. Production
defaults, data, and updater behavior remain unchanged.

## Testing

This project uses [Vitest](https://vitest.dev/) for testing with the Nuxt test utilities.

### Test Organization (Best Practice)

Tests are **colocated** with source files in `__tests__` directories:

```
utils/
  fileExplorer/
    TreeNode.ts
    __tests__/
      treeNode.test.ts    # Tests for TreeNode.ts
components/
  fileExplorer/
    FileItem.vue
    __tests__/
      FileItem.spec.ts    # Tests for FileItem.vue
```

This keeps tests close to the code they test, making them easier to find and maintain.

Every test also belongs to one feature group of the [test catalog](../TEST-CATALOG.md). Where one
`__tests__` directory would hold tests of more than one group, each group has its own sub-directory
there (for example `__tests__/agent-runs/`) and the `__tests__` directory itself holds no test.
`pnpm check:test-catalog` (from the repository root) refuses a test that is in no group's folder; see
[TESTING.md, Keeping the catalog true](../TESTING.md#keeping-the-catalog-true).

### Running Tests

```bash
# Run ALL tests (nuxt + electron)
pnpm test

# Run only Nuxt tests (recommended for most development)
pnpm test:nuxt

# Run only Electron tests
pnpm test:electron
```

### Running Specific Test Files

Use `pnpm test:nuxt` with the file path to run specific tests:

```bash
# Run a specific test file
pnpm test:nuxt utils/fileExplorer/__tests__/treeNode.test.ts --run

# Run component tests
pnpm test:nuxt components/fileExplorer/__tests__/FileItem.spec.ts --run

# Run with pattern matching (all files matching path)
pnpm test:nuxt components/settings --run
```

> **Note**: Use `--run` flag to run once and exit (non-watch mode).

### Packaged Electron E2E Launches

Use the reusable packaged launcher when a real Electron instance needs a
non-default backend port and isolated state. It builds the current host package
by default, chooses a safe free port and temporary root, waits for backend
health, prints machine-readable launch metadata, and cleans up only its owned
process tree and temporary root:

```bash
pnpm test:e2e:electron --adapter direct
pnpm test:e2e:electron --adapter playwright
```

To reuse an existing current-worktree artifact, pass `--skip-build`. An explicit
executable, port, or already-existing absolute data root may also be supplied:

```bash
pnpm test:e2e:electron \
  --skip-build \
  --adapter playwright \
  --executable /absolute/path/to/AutoByteus \
  --port 31001 \
  --data-root /absolute/path/to/existing-safe-e2e-root
```

The launcher preserves the caller environment for the desktop process, removes
an inherited `ELECTRON_RUN_AS_NODE`, and overlays
`AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE=e2e`,
`AUTOBYTEUS_ELECTRON_SERVER_PORT`, and
`AUTOBYTEUS_ELECTRON_DATA_ROOT`. In the `e2e` profile the embedded server
receives only a system-baseline environment (see the
[server environment policy](docs/electron_packaging.md#isolated-server-environment)),
plus `AUTOBYTEUS_TEST_VAULT` when the caller sets it, so an instance started with
it uses the HTTPS address and the caller’s private access file for read-only provider keys (see [TESTING.md](../TESTING.md#test-vault)).
Do not place the three isolation values in a repository `.env`, production
data-root `.env`, build profile, or alternate product name.

For long-lived isolated instances that agents control, screenshot and record,
use `pnpm isolated-app` from the repository root instead; see
[isolated app instances](../docs/isolated-app-instances.md).

For the complete five-scenario coexistence, routing, invalid-profile,
parallelism, updater, and cleanup probe, run:

```bash
pnpm test:e2e:electron:isolation \
  --skip-build \
  --executable /absolute/path/to/AutoByteus \
  --output-dir test-results/electron-launch-profile
```

The application requires an explicit data root to exist already and rejects a
symlink, filesystem root, relative path, or overlap with protected production
paths before stateful startup. Preparation-created temporary roots are removed
only after the selected adapter affirmatively confirms its whole process tree
is gone. Caller-supplied roots are retained. Port state is diagnostic only and
never authorizes process signaling or root deletion. See
[`docs/electron_packaging.md`](docs/electron_packaging.md#packaged-e2e-launch-profile)
for the full launch and ownership contract.

### Running Specific Test Cases

```bash
# Run tests matching a description
pnpm test:nuxt utils/fileExplorer/__tests__/treeNode.test.ts -t "childrenLoaded" --run

# Run with verbose output
pnpm test:nuxt components/fileExplorer/__tests__/FileItem.spec.ts --run --reporter=verbose
```

### Performance Tips

If your environment limits worker processes (e.g., containers):

```bash
pnpm test:nuxt components/settings/__tests__/settings/KeyVault.spec.ts --run --pool threads --maxWorkers 1 --no-file-parallelism --no-isolate
```

### Workspace Responsive Browser Probe

The adaptive `/workspace` shell has a focused browser probe that verifies the standard workspace route across narrow, constrained, short-height, and wide viewports while also checking that `/mobile` remains isolated to the phone/PWA shell. Start a frontend/backend target first, then run:

```bash
pnpm test:e2e:workspace-responsive -- --base-url http://127.0.0.1:3000 --output-dir ../tickets/<ticket-name>/probes/api-e2e
```

The probe uses Chrome/Chromium through Playwright Core. If automatic discovery does not find a browser, pass `--browser-executable <path>` or set `PLAYWRIGHT_CHROME_EXECUTABLE_PATH=<path>`.

### Projects Primary Navigation Browser Probe

From the repository root, after installing workspace dependencies, building
required workspace contracts and running `pnpm -C autobyteus-web exec nuxt prepare`:

```bash
pnpm -C autobyteus-web test:e2e:projects-navigation --output-dir <fresh-evidence-directory>
```

The durable `tests/e2e/projects/projects-primary-navigation-probe.mjs` CLI uses a free-port
Nuxt server, fresh headless Chrome and temporary fixture pages. It checks the
real default layout and both navigation consumers: the exact order with
Projects and Applications always shown, Projects routing/new-subroute active state
and folder icon, fitting compact redock, 390px transient drawer interaction, and
existing mobile-prefix eligibility. See [Projects navigation](docs/projects.md#primary-navigation).

Chrome must be available; use `--browser-executable <path>` or
`PLAYWRIGHT_CHROME_EXECUTABLE_PATH` if automatic discovery fails. Relative output
paths resolve from `autobyteus-web/`; the default is
`test-results/projects-primary-navigation`. Existing `evidence.json` or temporary
fixture pages are refused instead of overwritten. Optional `--ledger-file <path>`
appends per-case results; use an initialized ticket-local ledger.

Inspect `evidence.json` assertions, page errors and cleanup receipts, not just
screenshots. The probe closes its browser, stops its exact Nuxt process
group/listener and removes its temporary pages on success or failure. Capability
inputs and backend reads are deterministic fixtures; no user's app/data,
backend CRUD, model execution, packaged Electron or paired-phone full shell is
certified. A narrow desktop viewport is not mobile Projects support.

### Diagram Zoom Viewer Browser Probe

The shared Markdown Mermaid viewer has a self-starting browser probe covering inline sizing; fine-pointer rest/hover/focus chrome; no-hover, coarse-pointer, and hybrid fine-primary/coarse-secondary fallbacks; the four uniform icon-only viewer actions; open/fit/zoom/pan; keyboard and touch input; link routing; render lifecycle; localization; focus containment; narrow/200%-text layouts; and a diagram opened from an already-maximized artifact preview. The nested scenario checks viewer-over-host stacking and hit ownership, retained artifact path/content/Preview/maximize state, one-live-SVG restoration, layer-scoped close/backdrop/first-`Escape` dismissal, later host dismissal by a distinct `Escape`, and repeated-cycle cleanup. It installs a temporary Nuxt fixture route, starts an owned development server, runs Chrome through Playwright Core, and removes owned resources before returning:

```bash
pnpm test:e2e:diagram-zoom-viewer -- --output-dir test-results/diagram-zoom-viewer-$(date +%Y%m%dT%H%M%S)
```

The output directory must be new or empty: the probe refuses a non-empty one and exits without writing.

The probe chooses a free local port by default. Use `--port <port>` to pin it. If automatic browser discovery does not find Chrome/Chromium, pass `--browser-executable <path>` or set `PLAYWRIGHT_CHROME_EXECUTABLE_PATH=<path>`.

### Codex Command Failure Detail Browser Probe

The failed Codex command diagnostic has a self-starting renderer probe for the
existing center tool card and Activity card. It mounts both production
components with the same multiline failed-event error, asserts exact DOM text
and computed whitespace preservation at desktop and narrow viewports, captures
screenshots, and removes only its owned Nuxt fixture and process:

```bash
pnpm test:e2e:codex-command-failure-detail -- --output-dir ../tickets/<ticket-name>/probes/api-e2e/browser
```

For either probe, use `--port <port>` to pin the port. If automatic browser discovery does not find
Chrome/Chromium, pass `--browser-executable <path>` or set
`PLAYWRIGHT_CHROME_EXECUTABLE_PATH=<path>`.

### Agent Org Role-Label Browser Probe

The Agent Org list/detail role-label regression has a self-starting full-stack
probe. It writes current-format Agent, Team, Team-local Agent, and Org packages
only under a temporary data root; starts an owned built backend and Nuxt server;
and runs Chromium against the real GraphQL boundary. It verifies stable visible
and accessible Org roles, zero exact-reference reads while browsing, aggregate
Team-role topology, ID-free transport/incomplete failure handling, stale-detail
retirement, preserved definition-name authoring selectors, unchanged fixture
bytes, and owned cleanup:

```bash
pnpm test:e2e:agent-org-role-labels -- --output-dir test-results/agent-org-role-labels
```

Use `--scenario list|detail|failure|lifecycle` for one independently meaningful
case. After the backend has already been built in the current worktree,
`--skip-server-build` avoids rebuilding it. If automatic browser discovery does
not find Chrome/Chromium, pass `--browser-executable <path>` or set
`PLAYWRIGHT_CHROME_EXECUTABLE_PATH=<path>`.

### Agent Org Draft-Retention Browser Probe

The session draft-retention regression has a self-starting Chromium probe that
mounts the production Agent Org workspace view and shared composer with
current-format isolated contexts. It exercises cross-root and same-root member
navigation, unmount/remount through standalone surfaces, new/existing Agent and
Team parity, and a real browser file input whose multipart response is delayed
until another Org is visible. The probe starts only an owned Nuxt process and
loopback REST fixture, records semantic/store/request evidence and screenshots,
and removes its temporary route and processes:

```bash
pnpm test:e2e:agent-org-draft-retention -- --output-dir test-results/agent-org-draft-retention
```

Use `--port <port>` to pin the Nuxt port. If automatic browser discovery does
not find Chrome/Chromium, pass `--browser-executable <path>` or set
`PLAYWRIGHT_CHROME_EXECUTABLE_PATH=<path>`.

## GraphQL Codegen

`generated/graphql.ts` is generated from the server's GraphQL schema; do not edit it by hand.

```bash
pnpm codegen:local   # builds the server, prints its schema in-process (no running app, no user data), regenerates the file
pnpm codegen:check   # the same into a temporary file; fails when generated/graphql.ts is out of date
pnpm codegen         # generates from a running server: BACKEND_GRAPHQL_BASE_URL=<url>
```

Both `:local` commands build the server first (the schema is printed from its build), so a stale build cannot give a false pass.
The server's architecture test `tests/architecture/others/web-generated-graphql-current.test.ts` runs the same check against the schema
built from source, so `pnpm -C autobyteus-server-ts test:unit` fails when the file is behind.

## Declared Imports

`node scripts/check-declared-imports.mjs autobyteus-server-ts autobyteus-web` (from the repository root) fails when a package
imports something its `package.json` does not declare, or when the server's runtime code (`src/`) imports a development
dependency (the release package is made with `pnpm deploy --prod`). Run by `scripts/tests/test_declared_imports.py`.

## Available Scripts

- `pnpm dev`: Start development server (browser-based)
- `pnpm build`: Build for web production
- `pnpm test`: Run tests
- `pnpm test:e2e:electron`: Build or reuse a packaged app and run one isolated direct/Playwright launch smoke
- `pnpm test:e2e:electron:isolation`: Run the complete packaged Electron isolation probe and write evidence
- `pnpm test:e2e:workspace-responsive`: Run the standard workspace responsive browser probe against a running frontend/backend target
- `pnpm test:e2e:diagram-zoom-viewer`: Run the self-starting shared Markdown Mermaid viewer browser probe
- `pnpm test:e2e:codex-command-failure-detail`: Run the self-starting center/Activity failed-command diagnostic browser probe
- `pnpm test:e2e:agent-org-role-labels`: Run the self-starting real-backend Agent Org role-label probe
- `pnpm test:e2e:agent-org-draft-retention`: Run the self-starting Agent Org/Agent/Team session draft-retention browser probe
- `pnpm preview`: Preview web production build
- `pnpm prepare-server`: Prepare the backend server for packaging with Electron
- `pnpm build:electron:linux`: Build desktop application for Linux host architecture
- `pnpm build:electron:linux:x64`: Build desktop application for Linux x64 on a native x64 Linux host
- `pnpm build:electron:linux:arm64`: Build desktop application for Linux ARM64 on a native ARM64 Linux host
- `pnpm build:electron:windows`: Build desktop application for Windows
- `pnpm build:electron:mac`: Build desktop application for macOS
- `pnpm codegen:local` / `pnpm codegen:check`: Regenerate / check the GraphQL types against the current server schema
- `pnpm codegen`: Generate GraphQL types from a running server

## Project Structure

- `components/`: Vue components
- `pages/`: Application pages and routing
- `store/`: Pinia stores
- `electron/`: Electron-specific code
  - `main.ts`: Main Electron process
  - `launch-profile/`: Early production/E2E profile validation and path planning
  - `preload.ts`: Preload script for renderer process
  - `nodeRegistryStore.ts`: Embedded/remote node registry persistence for Electron
  - `server/`: Backend server lifecycle management
- `scripts/electron-e2e/`: Shared preparation, direct/Playwright adapters, owned process-tree control, and cleanup session
- `shared/`: Shared Electron/Nuxt runtime constants such as the embedded server URL contract
- `resources/`: External resources
  - `server/`: Backend server files (populated by prepare-server script)
- `tests/`: Additional test files
- `composables/`: Vue composables
  - `useServerConfig.ts`: Server configuration management
