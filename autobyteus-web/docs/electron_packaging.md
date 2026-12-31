# Electron Packaging and Server Management

This document describes the design and implementation of the **Electron desktop packaging** in autobyteus-web, which runs a local AutoByteus backend server for the desktop application. On macOS and Linux the app bundles that server. On Windows it carries no server: AutoByteus runs in its own WSL Linux ([Windows: AutoByteus in its own Linux](#windows-autobyteus-in-its-own-linux)).

## Overview

AutoByteus is packaged as an Electron application that:

- Provides a native desktop experience across Windows, macOS, and Linux
- Bundles, on macOS and Linux, a prepared Node.js backend server with production dependencies and native modules
- Sets up and runs, on Windows 11 x64, its own WSL Linux that holds the server
- Manages the server lifecycle automatically
- Uses IPC for secure communication between main and renderer processes

## Architecture

```mermaid
graph TB
    subgraph Electron
        Main[Main Process<br/>main.ts]
        Preload[Preload Script<br/>preload.ts]
        Renderer[Renderer Process<br/>Nuxt App]
    end

    subgraph ServerManagement
        Factory[ServerManagerFactory]
        Status[ServerStatusManager]
        Base[BaseServerManager]
        Native[NativeServerManager]
        Linux[LinuxServerManager]
        Mac[MacOSServerManager]
        Win[WindowsServerManager]
    end

    subgraph WindowsOnly["Windows only"]
        WSL[Own WSL Linux<br/>AutoByteus distribution]
    end

    subgraph Resources
        Server[Bundled Server<br/>Node.js app]
        Data[Profile-selected Mutable State Root]
    end

    Main --> Factory
    Factory --> Linux & Mac & Win
    Linux & Mac --> Native
    Native --> Base
    Win --> Base
    Win --> WSL
    Main --> Status
    Status --> Base
    Main <--> Preload
    Preload <--> Renderer
    Native --> Server
    Native --> Data
```

## Directory Structure

```
autobyteus-web/
├── electron/
│   ├── main.ts                 # Main process entry point
│   ├── preload.ts              # Secure API bridge to renderer
│   ├── logger.ts               # File and console logging
│   ├── types.d.ts              # TypeScript definitions
│   ├── application/
│   │   └── electronApplication.ts  # Post-profile app lifecycle owner
│   ├── launch-profile/             # Early production/E2E profile and path safety
│   ├── shared/
│   │   └── embeddedServerConfig.ts  # Stable embedded server URL/port defaults
│   ├── server/
│   │   ├── baseServerManager.ts      # Abstract base class
│   │   ├── linuxServerManager.ts     # Linux implementation
│   │   ├── macOSServerManager.ts     # macOS implementation
│   │   ├── nativeServerManager.ts    # Shared by macOS and Linux (bundled server)
│   │   ├── windowsServerManager.ts   # Windows: holds the WSL starter
│   │   ├── serverManagerFactory.ts   # Factory pattern
│   │   ├── serverStatusManager.ts    # Status bridge/events
│   │   ├── serverStatusEnum.ts       # Status enum
│   │   ├── services/                 # Extracted services
│   │   │   ├── AppDataService.ts     # Directory/config management
│   │   │   ├── HealthChecker.ts      # Health polling logic
│   │   │   └── index.ts              # Service exports
│   │   └── __tests__/                # Server tests
│   └── utils/
│       ├── shellEnv.ts         # PATH from login shell
│       └── __tests__/          # Utils tests
├── scripts/
│   ├── run-electron-e2e.mjs        # Thin packaged E2E command
│   └── electron-e2e/                # Preparation, adapters, process ownership, cleanup
├── tests/e2e/
│   └── electron-launch-profile-probe.mjs  # Durable packaged isolation probe
├── build/
│   ├── scripts/
│   │   ├── build.ts                # electron-builder script
│   │   ├── macSign.ts              # macOS signing adapter
│   │   ├── macSigningPolicy.ts     # macOS entitlement classifier
│   │   ├── macSigningDiscovery.ts  # macOS signing subject discovery
│   │   └── generateIcons.ts        # Icon generation
│   └── icons/                      # Platform-specific icons
└── resources/
    └── server/                 # Bundled Node.js server
```

---

## Server Manager System

### BaseServerManager

Abstract class providing platform-agnostic server lifecycle management:

| Method            | Description                             |
| ----------------- | --------------------------------------- |
| `startServer()`   | Initialize and start the backend server |
| `stopServer()`    | Gracefully stop the server process      |
| `isRunning()`     | Check if server is running and ready    |
| `getServerUrls()` | Get all API endpoint URLs               |
| `getServerPort()` | Return the active profile-selected port |
| `getAppDataDir()` | Application data directory (macOS and Linux) |

Key features:

- **EventEmitter-based**: Emits `ready`, `error`, and `stopped` events
- **Profile-selected port**: Uses `29695` in production and the validated
  non-default port in an explicit E2E launch
- **First-run initialization**: Copies required config files on first launch
- **Validation**: Checks for required server files before starting
- **Port waiting**: Ensures port is free before binding

### Backend port conflict recovery

An occupied required backend endpoint produces a structured `port-conflict`
diagnostic: port, inspection status, observation time, and current PID/executable
identity where available. Owner lookup is bounded and advisory; denied, missing
or racing inspection does not invent an owner. Full command arguments are not
used as the default identity display. Non-address startup failures keep their
own diagnosis.

The default error surface shows the conflict and safe recovery without opening
technical details. Restart Server controls only this application's managed
backend; it cannot release another application's listener. Verify the other
application, stop or reconfigure it independently, then retry. Resetting server
data does not free a port and is not offered as conflict recovery. Retrying
while the external owner remains leaves it untouched; a healthy retry clears
the stale diagnostic. Port-owner information never authorizes automatic kills.

ERROR is a stopped state. While the server is in ERROR, `checkServerHealth()`
answers `error` / "Server is not running" (not the STARTING-era "still
starting"). The renderer's fallback health poller (`serverStore`) calls health
only in STARTING and RESTARTING and stops once RUNNING; its timer ticks idle in
any other status. Entering ERROR also clears the stale health text. Restart
Server moves the status to RESTARTING, which resumes the poll until RUNNING.

### Confirmed backend and application shutdown

Each managed backend child has a `ManagedBackendShutdownClient` bound to that
captured child and the versioned `autobyteus.embedded-server.shutdown.v1`
ready/request/complete/failed protocol. Capability readiness is separate from
HTTP health. Graceful stop requests the backend's shared close owner, including
startup cancellation; success requires a complete result and exit code zero,
not merely signal delivery or pipe EOF. Missing/failed acknowledgement,
disconnection and forced fallback remain incomplete cleanup, not clean success.
Windows does not use this protocol: its server runs inside WSL, and the app
stops it there ([Windows: AutoByteus in its own Linux](#windows-autobyteus-in-its-own-linux)).

The desktop waits up to 20 s for the server to exit; the server bounds its own
cleanup at 10 s and then sweeps the processes it started, so a busy quit
normally ends within seconds. Client connections do not hold the server's
close: one that never sent a request is closed at once, and a request in
progress gets up to 2 s to finish (see the server's `agent_execution.md`).
Only when the server does not exit in that window does the force step run. On macOS/Linux it stops the server's whole tree, not
the server alone (`BaseServerManager.forceStop`, `serverProcessTree.ts`): it
reads the process table asynchronously (2 s timeout) and records the server's
descendants in its process group and the groups they lead, sends them SIGTERM
(runtime CLIs end their own tool commands on SIGTERM, not on SIGKILL or EOF),
SIGKILLs the server, and after up to 1.5 s SIGKILLs the recorded survivors. The
2 s exit confirmation is unchanged.

`ApplicationShutdown` prevents normal `will-quit` completion until shared
resource cleanup finishes, with a 30-second application deadline (210 seconds on
Windows, where the WSL stop is slower) and log flush.
Repeated quit requests share the work; the updater's explicit installation path
uses the same preparation. Backend restart and application quit drain the host's
owned native command scope, including work retained after an agent ends;
provider shutdown remains provider-owned. Ordinary agent stop does not acquire
a new preview-killing policy. Failures are reported instead of declared clean.

"Install update and restart" prepares with the same stop
(`ElectronApplication.prepareForInstall`). When that stop is incomplete but the
server process is confirmed gone (`BaseServerManager.isServerProcessGone()`: no
server process, or it has an exit code or signal), the incomplete stop is still
logged as "Application shutdown incomplete", and
`ApplicationShutdown.acceptIncompleteStopForInstall()` lets `will-quit` pass, so
the update installs and the app restarts. Only when the server's exit is not
confirmed does the install stop with the existing error. A normal quit after an
incomplete stop still ends with `app.exit(1)`.

### Delayed startup is informational

Startup calls share one pending attempt, including port preflight. After 100 seconds
of waiting for child health, the process owner emits a one-time delayed-start notice;
it does not fail, kill/restart the backend, or launch another child. The existing
status snapshot carries that message while remaining STARTING or RESTARTING.
Only current-child health establishes readiness. Genuine setup, structured fatal,
and process failures still terminate startup; explicit stop cancels pending
observations. Old attempt cleanup cannot clear a successor.

The loading overlay and server monitor display the notice with existing diagnostics.
Ready, error, or a new attempt clears it. A living but unresponsive backend may stay
pending: elapsed time is not proof of either failure or migration progress.
Per-request health, port-release, and shutdown deadlines remain operation-specific.
This does not change backend migrations or data readiness policy. Validate delayed
desktop behavior with disposable data in a normal window-first Electron launch,
not by launching against a user's existing profile.

### Platform-Specific Managers

| Platform | Class                  | What it starts                                     |
| -------- | ---------------------- | -------------------------------------------------- |
| Linux    | `LinuxServerManager`   | The bundled `dist/app.js` (Node)                   |
| macOS    | `MacOSServerManager`   | The bundled `dist/app.js` (Node)                   |
| Windows  | `WindowsServerManager` | The starter inside the app's own WSL Linux (`wsl.exe`) |

`LinuxServerManager` and `MacOSServerManager` extend `NativeServerManager`, which
extends `BaseServerManager` and owns the bundled server root (`getServerRoot()`),
its data folder and its reset. `WindowsServerManager` extends `BaseServerManager`
directly. Each implements `launchServerProcess()`.

### Windows: AutoByteus in its own Linux

On Windows 11 x64 the app installs no server and runs none natively
(autobyteus-792). Its node lives in a WSL 2 distribution of its own, named
`AutoByteus`, whose disk is in `Linux` inside the data folder chosen at the
first start ([Where the program and the data are](#where-the-program-and-the-data-are)).
The window reaches it at
`http://localhost:29695` and treats it as the app's own node, except that it does
not share this PC's files: agents see Windows folders only through the Shared
folders list. macOS and Linux are unchanged.

**What the Linux is.** The release's WSL archive: the server Docker image built
from the same commit, with the WSL layer
(`autobyteus-server-ts/docker/wsl/layer/`), exported as `tar.gz`. It runs like a Docker
node: a root start script (`/usr/local/bin/autobyteus-wsl-start`) mounts only the
recorded folders, starts the node desktop (TigerVNC on a private Unix socket,
Xfce, Chromium) and runs the node starter as `vncuser`, which is not a sudoer.
WSL's Windows drive automount, `fstab` mounts and Windows interop are off
(`wsl.conf`). The desktop's programs wait for their screen server before they
start (`wait-for-x-wsl.sh`, at most 30 seconds): a program started earlier falls
back to loopback TCP, and WSL's mirrored networking does not refuse a closed
127.0.0.1 port, so it waited about two minutes and the desktop stayed black.

**First start** (`electron/windows/windowsSetup.ts`):

1. Checks: Windows 11, x64, virtualization on, and a drive with room. C: must
   keep at least 10 GB free after the setup, and the setup stops when C: would
   keep less than 5 GB. It proposes the drive that holds an unfinished download,
   else the program's drive, else the first drive that fits, preferring one other
   than C:. A drive you choose goes first. The screen names the data folder, also
   for each drive in the list.
2. Turns on WSL when it is off (`wsl --install --no-distribution`, with Windows's
   permission prompt), then asks for one restart. A `RunOnce` entry reopens the
   app after it. **Restart now** restarts the PC; if Windows refuses, the screen
   says to restart from the Start menu, offers Windows's message under Copy
   details and keeps Restart now to try again. Windows programs are started with
   a reduced environment (`wslHost.ts`), which must keep `COMPUTERNAME`:
   `shutdown.exe` exits 203 without it.
3. Downloads the archive of the app's own version:
   `autobyteus-wsl-<version>-x64.json` and the parts it lists
   (`.tar.gz.001`, …). Before each part and after every break, before it picks
   a source, the app asks our website,
   `GET https://autobyteus.com/rest/download-mirror`, whether it may use the
   [download mirror](../../RELEASE.md#download-mirror) (`releaseFiles.ts`). One
   yes covers the speed test and the download from the source that wins. The
   website says so in mainland China only. Anywhere else, and without a clear
   answer, everything comes from the GitHub release and nothing contacts the
   mirror. In mainland China the app loads the same 4 MB from both and goes on
   with the faster one; it takes the description from GitHub, and from the mirror
   only when GitHub's can't be read. After a break or 30 seconds without a byte it
   goes on by itself at the same byte. After 2 minutes of trying without one (time
   the PC sleeps is not counted) setup says the download didn't finish; **Try
   again** and the next start of the app go on where it stopped, on the same
   drive. Each part and the joined file are checked against their SHA-256
   (`wslArchive.ts`).
4. Imports it (`wsl --import … --version 2`), removes the download and starts
   the server.

**Later starts, quit and restart.** A later start goes straight to the server.
The app holds `wsl.exe … autobyteus-wsl-start --start` open and hands it the
launch credential on stdin. Quit asks the starter to stop inside the Linux
(`--stop`) and, if that fails, terminates only this distribution. **Your
AutoByteus → Restart** restarts the server; the Wi-Fi setup's restart button also
runs `wsl --shutdown`, which stops every WSL Linux on the PC, Docker Desktop's
included.

**The layer follows the app** (`electron/windows/wslLayer.ts`). The files the
WSL build writes on top of the base image (`docker/wsl/layer/`) ship in the
Windows app as `resources/wsl-layer.tar`. Before each start the app pipes that
tar into the Linux and runs `install-wsl-layer.sh` as root; the image build runs
the same script. When the Linux already holds the layer's id
(`/etc/autobyteus/wsl-layer-id`) it changes nothing. Otherwise it makes and checks
every file first, then replaces them and writes the id last. A failure is logged
and the Linux starts with its earlier files; the next start tries again. When
`wsl.conf` changed, the app terminates the distribution before starting it.

- A layer file may use only what every released archive already has. A change
  that needs a new package, base image or starter cannot go this way: it needs
  the base replaced, which the app cannot do yet.
- The id is a hash of the files' bytes, and the archive is built on Linux but the
  app on Windows: `.gitattributes` checks the layer out with LF, and the Windows
  build fails on a carriage return or, in CI, on a file that differs from `HEAD`.

**Updates.** The archive is used only to set the Linux up. After a desktop
update, the layer is brought to the app's version before the start (above), and
the app asks the node to switch to the app's own version before the
window uses it, with the same signed server packages (`linux-x64`) and the same
starter rollback as a Docker node
(`windowsServerManager.ts`, `afterHealth`).

The app cannot yet replace the Linux it set up. A change to the Docker
image's system part raises the level the image provides (`level`, now 4),
not the level a server package needs (`serverPackage.needsLevel`, now 3).
Raise the latter only for a real dependency. The release blocks a package
that needs more than the oldest installations provide (3), and runs the
package on a level 3 image before signing. If the starter still refuses an
update with `NEEDS_NEW_IMAGE`, Windows explains that this version cannot
run on the PC yet. **Continue** opens the previous version; the original
starter message stays in the log.

**Shared folders.** `%USERPROFILE%\AutoByteus-Shared` is always mounted, at
`/home/vncuser/AutoByteus-Shared`. Another Windows folder is mounted at
`/mnt/<drive>/…` with Read or Read, write, only after the user picks it. The app
keeps the list in `windows-shared-folders.json` in its `userData` and refuses a
drive root, the user profile, system and application data folders, folders that
hold sign-in keys and the folder that holds AutoByteus's data, wherever it is,
with everything inside and around it (`windowsSharedFolders.ts`,
`windowsPaths.ts`). Only local drive paths are accepted.

**Other devices.** Under WSL's default NAT networking only this PC reaches the
node, so the app offers the two `.wslconfig` lines for mirrored networking, the
Hyper-V firewall command and a WSL restart. It changes neither file nor firewall
itself.

#### Where the program and the data are

```text
D:\AutoByteus\        the install folder: the folder chosen in setup
   App\               the program; updates and uninstall only touch this
   Linux\             WSL's disk: agents, chats, settings and sign-ins
   downloads\         only during the first setup
```

The data is never inside `App`: the uninstaller electron-builder makes removes
the program's folder whole, on an uninstall and on every update
(autobyteus-1049). On the program's drive the data folder is the install
folder. On another drive, or for a program that is not in an `App` folder, it
is `<drive>:\AutoByteus` (`windowsDistribution.ts`). Once the Linux is set up,
the app takes the data folder from WSL's registration.

**Installing on Windows.** Setup installs for the signed-in user (HKCU)
without requesting administrator rights. The first page lets you choose
the folder, not who can use the app. The program goes into `App` inside that
folder; `AutoByteus` is added first when the path lacks it. A silent first
install does the same with the folder it is given. Before copying files, setup
tests whether you can write to the destination. If you can't, it returns to the
folder page. Choose a writable location, for example `D:\Program Files`
if your account can write there. Enabling WSL on first start is a separate
Windows permission request.

If AutoByteus is already installed for all users (HKLM), running setup
by hand stops before making changes. To switch, uninstall it once in
**Settings > Apps**. Choose **No** when asked to remove Your AutoByteus
and its data, then run setup again. This keeps your agents, chats and
settings. Silent setup without `--updated` exits with code 2 in this case.
When that copy, or one for the signed-in user, is in `<drive>:\AutoByteus`
itself, setup says instead not to uninstall it and to install the update from
the app.

**Copies from before autobyteus-1049** can have their program in
`<drive>:\AutoByteus`, where their data is too. Their uninstaller removes that
folder whole, so **update such a copy before you uninstall it**. Setup never
runs that uninstaller. On an update, or run by hand over a per-user copy, it
removes the copy's uninstall entry, installs into `<drive>:\AutoByteus\App` (or
the folder chosen on the folder page) like a first install, and then deletes the
old program files by name. Nothing is moved, and files it doesn't name stay.
Copies in any other folder update in place.

The assisted NSIS installer uses `customInstallMode` to skip the scope
choice, `customPageAfterChangeDir` for the write check and the `App` folder,
and `customHeader` for a section that runs before the template's own and takes
an old copy's uninstall entry away. The scope override does not apply to the
uninstaller. The all-users refusal in `customInit` exempts updates and their
elevated inner process so existing all-users copies can still update without
switching scope.

**Installing an update.** The update installs without the installer's pages and
reopens the app: the app calls `quitAndInstall(true, true)`, and the installer
also makes itself silent when `electron-updater` starts it (`customInit` in
`build/windows/installer.nsh`), because the arguments come from the version
already installed. A per-user copy updates in the same folder without a
permission prompt, even unattended. An all-users copy still shows Windows' permission
prompt. If the user declines it, or nobody is there to answer it during an
automatic update, nothing is installed and the app stays closed until it is
opened again.

**Uninstall** (`build/windows/installer.nsh`). An interactive uninstall asks
whether to remove **Your AutoByteus** and all its data and names the data
folder; the default is to keep it for the next install. A silent or update
uninstall always keeps it. Removing it unregisters the Linux and removes only
empty folders, never other files.

### ServerStatusManager

Bridges server events to the renderer process:

```typescript
// Events emitted to renderer via IPC
interface ServerStatusEvent {
  status: "starting" | "running" | "error" | "restarting" | "shutting-down";
  urls: { graphql; rest; ws; health };
  message?: string;
  healthCheckStatus?: string;
}
```

Methods:

- `initializeServer()` - Start server on app launch
- `restartServer()` - Stop and restart the server
- `checkServerHealth()` - Ping health endpoint
- `getStatus()` - Return current status object

---

## Main Process (main.ts)

Startup is ordered so no path-owning service can write before the launch profile
is known. The entry registers the privileged scheme, resolves and validates the
`production` or `e2e` profile, applies verified Electron paths, configures the
logger, checks the selected listener port in E2E mode, and only then dynamically
loads the application lifecycle owner. A malformed or partial E2E profile fails
before a backend, persistent session, or renderer window is created.

### Window Creation

- Creates a secure `BrowserWindow` with sandbox enabled
- Blocks unintended navigations and new windows for security
- Registers the privileged `local-file://` scheme before Electron becomes
  ready, then installs its request gate and response handler on the default
  session after readiness

#### Trusted Local File Preview Boundary

Event Monitor absolute-path previews may use local Electron access only after
explicit user activation and only when the trusted `electronAPI` bridge is
present. The renderer does not read the filesystem directly. Both the
`read-local-text-file` IPC handler and the `local-file://` protocol call the
shared `electron/localFileValidation.ts` boundary, which rejects malformed or
non-absolute paths and revalidates existence, regular-file status, and read
access immediately before text or media bytes are returned. Validation failures
are returned as stable local-preview error codes so the renderer can show a
localized, non-destructive Files state rather than native OS error text.

Binary local previews use one process-neutral URL contract owned by
`shared/localFileUrl.ts`: `local-file://local/<encoded-absolute-path>`. The
fixed lowercase `local` authority prevents Electron's standard-scheme parser
from reinterpreting the first POSIX path segment as a host. The full path stays
in the pathname so case, spaces, Unicode, `%`, `#`, Windows drive letters, and
other URL-significant characters survive a renderer/main round trip. Raw
context-locator ingress rejects a wrong authority, credentials, port, query,
fragment, malformed encoding, null byte, or noncanonical path before viewer
assignment. The main handler rechecks the canonical attributes still observable
on the request Electron delivers and requires the path to round-trip through
the shared builder. Electron's standard-scheme normalization can erase authored
credentials and ports before handler delivery, so handler parsing must not be
described as proof of the raw authored URL; the exact-frame gate and filesystem
validation remain authoritative. Do not add a second inline serializer or
response-local path decoder.

Event Monitor `file:` Markdown URIs are input tokens, not trusted local URLs.
The renderer classifies the raw token and emits only a transient action ID plus
the preserved raw provenance needed by the existing launcher. Electron binary
preview assignment then uses the canonical `local-file://local/...` builder
above; the authored `file:` URI is never assigned directly to a viewer or
persisted as a File Explorer locator.

The scheme has exactly four Electron privileges:

- `standard: true` for stable URL parsing and relative-resolution semantics;
- `stream: true` for native audio/video streaming and later-byte seeks;
- `supportFetchAPI: true` for the established Excel Fetch path; and
- `corsEnabled: true` for the established PDF.js XHR path and cross-protocol
  main-frame document requests.

Those capabilities are coupled to a fail-closed default-session
`webRequest.onBeforeRequest` gate. A request may reach `protocol.handle` only
when its `webContentsId` identifies a live registered `WorkspaceShellWindow`
and its exact `WebFrameMain` object is that window's current main frame.
Missing, destroyed, stale, unregistered, child-frame, and main-process
identities are canceled before any handler or filesystem access. Browser-tab
content remains in its separate Browser-owned session and does not acquire this
default-session capability. Never enable the four privileges without the gate,
replace exact frame identity with origin/header checks, or install the handler
in an ordinary browser session.

After authorization, `local-file-response.ts` owns the complete response
contract. It permits `GET` and `HEAD` only, revalidates and opens the file, sets
MIME type, `Accept-Ranges: bytes`, `Cache-Control: no-store`, and exact content
length, and returns:

- `200` for a full response;
- `206` with `Content-Range` for one valid closed, open-ended, or suffix byte
  range;
- `416` with `Content-Range: bytes */<size>` and no body for malformed,
  multi-range, empty-file-range, or unsatisfiable requests;
- `405` with `Allow: GET, HEAD` for another method; or
- `404` with no body when URL parsing, validation, open/stat, or response setup
  fails.

`HEAD` returns the same selected full/range status and headers without a body.
`file-byte-stream.ts` reads only the selected window in bounded chunks and
closes its file handle on completion, cancellation, and error. PDF.js XHR,
Excel Fetch, images, audio, and video all use this same authorized response
owner; do not add viewer-specific filesystem, IPC, Blob, or full-buffer
fallbacks.

This boundary is separate from browser/remote workspace access. A browser or
Phone Access client must first map a recognized host path into the active
workspace and use the existing authorized relative content route; it must not
send an arbitrary absolute path to the server. The `local-file://` protocol is
not an authorization mechanism for remote clients and must not be exposed as an
unvalidated renderer URL path.

### IPC Handlers

| Handler                | Purpose                          |
| ---------------------- | -------------------------------- |
| `get-server-status`    | Return current server status     |
| `restart-server`       | Restart the backend server       |
| `check-server-health`  | Ping server health endpoint      |
| `get-log-file-path`    | Get path to app log file         |
| `open-log-file`        | Open log file in system editor   |
| `read-log-file`        | Read last 500 lines of log       |
| `read-local-text-file` | Securely read local file content |
| `open-external-link`   | Open URL in system browser       |
| `application-page:open-url` | Open an application's outside link in the system browser after the host's checks (`{ applicationId, url }`; `http`/`https` only, checked again here; logs the application, never the URL; autobyteus-749) |
| `reset-server-data`    | Destructively clear the entire server app-data directory, including the application DB and derived vault key (macOS and Linux; refused on Windows) |
| `get-platform`         | Return OS platform string        |

### App Lifecycle

```mermaid
sequenceDiagram
    participant App as Electron App
    participant Window as BrowserWindow
    participant Status as ServerStatusManager
    participant Server as ServerManager

    App->>App: whenReady()
    App->>Window: createWindow()
    App->>Status: initializeServer()
    Status->>Server: startServer()
    Server->>Server: waitForPortToBeFree()
    Server->>Server: launchServerProcess()
    Server->>Server: waitForServerReady()
    Server-->>Status: emit('ready')
    Status-->>Window: IPC 'server-status'

    Note over Window: User closes window
    Window->>App: 'close' event
    App->>Window: send 'app-quitting'
    Window->>App: IPC 'start-shutdown'
    App->>App: app.quit()
    App->>Server: stopServer()
    Server-->>App: resolved
    App->>App: logger.close()
```

---

## Preload Script (preload.ts)

Exposes a secure `electronAPI` to the renderer process via `contextBridge`:

```typescript
window.electronAPI = {
  // Server control
  getServerStatus: () => Promise<ServerStatus>,
  restartServer: () => Promise<ServerStatus>,
  checkServerHealth: () => Promise<HealthStatus>,
  onServerStatus: (callback) => () => void,

  // App updates
  getAppUpdateState: () => Promise<AppUpdateState>,
  checkForAppUpdates: () => Promise<AppUpdateState>,
  downloadAppUpdate: () => Promise<AppUpdateState>,
  installAppUpdateAndRestart: () => Promise<{ accepted: boolean }>,
  onAppUpdateState: (callback) => () => void,

  // File operations
  getLogFilePath: () => Promise<string>,
  openLogFile: (path) => Promise<Result>,
  readLogFile: (path) => Promise<Result>,
  readLocalTextFile: (path) => Promise<Result>,
  getPathForFile: (file: File) => string,

  // System
  openExternalLink: (url) => Promise<Result>,
  getPlatform: () => Promise<string>,

  // Recovery
  clearAppCache: () => Promise<Result>,
  resetServerData: () => Promise<Result>,

  // Shutdown
  onAppQuitting: (callback) => void,
  startShutdown: () => void,
}
```

---

## Build System

### electron-builder Configuration

Located in `build/scripts/build.ts`:

```typescript
const options: Configuration = {
  appId: "com.autobyteus.app",
  productName: "AutoByteus",
  copyright: PRODUCT_COPYRIGHT,
  directories: { output: "electron-dist" },
  files: ["dist/**/*", "package.json"],
  extraMetadata: { main: "dist/electron/main.js" },
  asar: true,
  mac: {
    extraResources: [{ from: "resources/server", to: "server" }],
    hardenedRuntime: true,
    entitlements: "build/entitlements.mac.plist",
    sign: "./build/dist/macSign.js",
  },
  linux: {
    extraResources: [{ from: "resources/server", to: "server" }],
  },
  nsis: { include: "build/windows/installer.nsh" }, // Windows carries no server
  extraResources: [
    { from: "build/icons", to: "icons" },
    NO_VNC_THIRD_PARTY_NOTICE_EXTRA_RESOURCE,
    ...PRODUCT_LICENSE_EXTRA_RESOURCES,
    ISOLATED_LAUNCH_MARKER_EXTRA_RESOURCE,
  ],
  // Platform-specific configurations...
};
```

### Product Licence Packaging

Every desktop build ships the AutoByteus product licence. `build/scripts/productLicensePackaging.ts` owns these entries:

- `PRODUCT_LICENSE_EXTRA_RESOURCES` copies three files into the packaged resources directory (`Contents/Resources/` on macOS, `resources/` on Windows and Linux):
  - `LICENSE`, the package's own verbatim AGPL-3.0 text;
  - the repository-root `LICENSING.md`;
  - the repository-root `NOTICE`.
- `PRODUCT_COPYRIGHT` is the electron-builder `copyright` value. It becomes the macOS About-panel line (`NSHumanReadableCopyright`) and the Windows `LegalCopyright` file property. Do not override the About panel in code.
- The build preflight in `build/scripts/build.ts` fails if any of the three source files is missing.

`tests/integration/build-release/product-license-packaging.integration.test.ts` covers this contract. The licensing model itself is defined in the root `LICENSING.md`. `scripts/check_licensing.py` guards it and runs as a gate in every release workflow.

### Platform Targets

| Platform | Target         | Artifact Pattern                        |
| -------- | -------------- | --------------------------------------- |
| Linux    | AppImage       | `AutoByteus_<flavor>_linux-x64-{version}.AppImage` / `AutoByteus_<flavor>_linux-arm64-{version}.AppImage` |
| Windows  | NSIS installer | `AutoByteus_<flavor>_windows-{version}.exe`      |
| macOS    | DMG + ZIP      | `AutoByteus_<flavor>_macos-{arch}-{version}.dmg/.zip` |

Flavor resolution:

- `personal` -> `AutoByteus_personal`
- `enterprise` -> `AutoByteus_enterprise`
- Resolution order in `build/scripts/build.ts`:
  1. `AUTOBYTEUS_BUILD_FLAVOR` env override (`personal` or `enterprise`)
  2. Git context inference (`personal` / `enterprise` branch detection)
  3. Safe fallback: `enterprise`

### Linux AppImage Runtime

The AppImage runtime is the program at the start of the AppImage file: it mounts
or extracts the embedded image and runs its `AppRun` (the native launcher).
`build/scripts/linuxAppImageBuild.ts` (`buildLinuxAppImage`, called by both Linux
branches of `build.ts`) builds the AppImage of each Linux arch:

| Arch  | Runtime | What the user's system needs |
| ----- | ------- | ---------------------------- |
| arm64 | Static AppImage type2 runtime (electron-builder's `appimage@1.0.3` release): no shared-library dependency | FUSE 3 (`fusermount3`) to mount; without FUSE, run it with `--appimage-extract-and-run` |
| x64   | electron-builder 25's legacy `appimage-12.0.1` runtime: needs `libz.so.1` and loads `libfuse.so.2` | `libfuse2` to mount (not installed by default on Ubuntu 22.04+); without it, `--appimage-extract-and-run` |

arm64 uses the static runtime because the legacy arm64 runtime needs `libz.so`,
which only zlib's development package installs, so no stock arm64 desktop could
start it (autobyteus-28). electron-builder 25 has no option for the runtime: its
`app-builder` takes the toolset folder `$ELECTRON_BUILDER_CACHE/appimage/appimage-12.0.1`
and prepends that folder's `runtime-arm64`. For the arm64 build only,
`build/scripts/arm64AppImageRuntime.ts` prepares that folder under
`autobyteus-web/node_modules/.cache/autobyteus-arm64-appimage-toolset`: it
downloads the official `appimage-12.0.1` toolset and the static runtime from
electron-builder's GitHub releases, checks their pinned sha256 values, replaces
`runtime-arm64`, and `buildLinuxAppImage` points `ELECTRON_BUILDER_CACHE` there
for that build only. The build fails if a download or checksum fails, or if the
produced AppImage does not start with the pinned static runtime. A later run
reuses the folder only when its `runtime-arm64` has the pinned digest. x64 builds
use electron-builder unchanged.

When electron-builder is upgraded to 26 or later, replace this prepared toolset
with electron-builder's own `toolsets.appimage` option. Before that upgrade, check
that 26 still packages `resources/server/node_modules`: every 26.x release drops a
copy source's root `node_modules` (autobyteus-28 IR-001, FU-003).

Without FUSE, the arm64 AppImage's `--appimage-extract-and-run` (or
`APPIMAGE_EXTRACT_AND_RUN=1`) leaves the whole extracted app (about 1.2 GB) in
`$TMPDIR/appimage_extracted_<md5>` after the app quits: the static runtime does not
remove it, although the legacy runtime did. A later start of the same version
reuses that folder, so one copy per version remains; where `/tmp` is a tmpfs it
uses memory until reboot. The cleaner choice without FUSE is to extract once with
`--appimage-extract` and start `squashfs-root/AppRun`, which leaves nothing in
`$TMPDIR` (the user owns `squashfs-root/`). A system with FUSE 3 mounts the image
and never takes this path. Upstream has the cleanup in its source but not in its
released binaries (autobyteus-28 DEC-006, FU-004); drop this note when the pinned
runtime is updated to a release that removes the folder.

The Desktop Release runs each Linux AppImage in a clean `ubuntu:24.04` container
of the runner's architecture, without `libz.so`
(`scripts/desktop-package/verify-clean-image-runtime.mjs`), because the build
runner has libraries a stock desktop lacks.

### Electron Runtime Baseline

The desktop runtime is pinned in `autobyteus-web/package.json` as exact
`electron@42.11.16` (Chromium 148, Node.js 24.19). Keep this as an explicit,
reviewed runtime baseline instead
of a semver range or minimum-fixed-version pin because Electron major upgrades
change Chromium, Node.js, native-module ABI, packaging behavior, and updater
behavior together.

When the Electron baseline changes:

- update `autobyteus-web/package.json` and the root workspace `pnpm-lock.yaml`
  together;
- treat the repository-root `pnpm-lock.yaml` as the canonical lockfile for the
  workspace and do not reintroduce a package-local `autobyteus-web/pnpm-lock.yaml`;
- validate the installed Electron package metadata and the packaged app bundle
  report the intended Electron version;
- rebuild native modules for the target Electron ABI before packaging;
- run focused Electron tests plus at least one desktop package smoke build before
  claiming release readiness.

### noVNC Runtime and Third-Party Notice Packaging

The VNC viewer uses the official package-root `@novnc/novnc` export rather than a
checked-in provider source tree. The dependency is intentionally pinned to exact
development build `1.7.0-g7c36fab` because that build preserves the approved
automatic asynchronous clipboard behavior. Do not replace it with stable
`1.7.0`, a floating tag/range, a deep import, or a local fallback without a
separate behavior review.

`public/THIRD_PARTY_NOTICES/noVNC-1.7.0-g7c36fab.txt` is the canonical
distributable notice for this exact provider build. It contains the upstream
notice, authorship and embedded-component attribution, the MPL-2.0 text, and
links to the exact corresponding source commit and archive.

The notice has three packaging projections owned by
`build/scripts/noVncThirdPartyNotice.ts`:

- normal Nuxt generation copies it to
  `dist/public/THIRD_PARTY_NOTICES/noVNC-1.7.0-g7c36fab.txt`;
- Electron generation copies it to
  `dist/renderer/THIRD_PARTY_NOTICES/noVNC-1.7.0-g7c36fab.txt`;
- electron-builder copies the canonical source into the packaged application's
  `THIRD_PARTY_NOTICES/noVNC-1.7.0-g7c36fab.txt` resource path.

The desktop build preflight requires both the canonical source and the generated
Electron renderer copy before invoking electron-builder. The `extraResources`
mapping deliberately uses the canonical source, so the application resource is
not coupled to a Nuxt output directory while the preflight still proves that the
Electron renderer distribution contains the same notice.

Treat every noVNC provider upgrade as one atomic change. Update and verify all of
the following together:

1. the exact dependency version and root workspace lockfile integrity;
2. the package-root import contract and the narrow ambient declaration in
   `types/novnc.d.ts` (remove the local declaration if upstream eventually ships
   sufficient root types; never keep two type authorities);
3. required clipboard behavior and the absence of a vendored/deep/fallback
   provider path;
4. the versioned notice filename, package/commit provenance, corresponding-source
   links, upstream license contents, and helper constants;
5. generic web, Electron renderer, and packaged application notice outputs; and
6. `tests/integration/computers/novnc-package-contract.integration.test.ts`, focused VNC
   lifecycle coverage, Nuxt generation, and a desktop package smoke build.

Do not move to a future stable noVNC release merely because its version is newer.
First prove that it contains the automatic clipboard path represented by the
currently selected upstream build, or explicitly redesign and approve clipboard
ownership before changing the pin.

### Build Commands

```bash
# Build for the current platform (run from the repository root)
pnpm -C autobyteus-web build:electron:mac        # macOS
pnpm -C autobyteus-web build:electron:linux      # Linux (host architecture)
pnpm -C autobyteus-web build:electron:windows    # Windows

# Build for a specific Linux architecture
pnpm -C autobyteus-web build:electron:linux:x64
pnpm -C autobyteus-web build:electron:linux:arm64

# Build for all platforms. The Linux target uses the native Linux host architecture
# and fails if a Linux package is requested from a non-Linux host, so run it on Linux.
pnpm -C autobyteus-web build:electron
```

Each script runs the boundary guards, the web type check (`pnpm typecheck`, which first builds
`@autobyteus/application-sdk-contracts`, so it needs no earlier build; see the Web typecheck layer in
[TESTING.md](../../TESTING.md#test-layers)), `prepare-server`, `generate:electron` and `transpile-electron`, compiles
`build/tsconfig.json`, then runs `build/dist/build.js` (the platform flag is passed to it). A type error in a
production file, or test-file errors that no longer match `typecheck-baseline.json`, stop the build. The packaged
Electron harness (`pnpm test:e2e:electron`) builds the current host with the matching script.

The package keeps the ordinary `AutoByteus` product name, app ID, signing
configuration, and release/update channel in both runtime profiles. E2E values
are launch inputs; there is no separate E2E artifact or artifact naming scheme.

`scripts/prepare-server.sh` (macOS and Linux) builds the Node server, deploys it into `resources/server`, and rebuilds native modules (e.g., `node-pty`) for the Electron runtime. Native rebuilds use the direct `@electron/rebuild` dev dependency, exposed through the `electron-rebuild` CLI, and the script fails if that workspace-provided CLI is unavailable. Do not add a `pnpm dlx electron-rebuild` fallback: ad-hoc fallback installs can resolve a rebuild stack that is not reviewed with the pinned Electron ABI.
The server package holds runtime content only: `autobyteus-server-ts/package.json` `files` lists `dist`, `prisma` and `application-packages` (plus the files npm and pnpm always include), and the script deploys it with `pnpm deploy --legacy --prod`, so development packages stay out. The Prisma CLI, which the running server starts to migrate its database, is therefore a production dependency of the server. Every install of a release build follows `pnpm-lock.yaml` (`--frozen-lockfile`): the prepare script, the Docker builder and the release workflow. `pnpm deploy` also leaves a mirrored `node_modules/.bin` folder under `autobyteus-server-ts/autobyteus-web/`; the script removes it. Source checks for these rules: `scripts/tests/test_install_from_lockfile.py` and `autobyteus-server-ts/tests/architecture/build-release/server-package-contents.test.ts`.
On Windows `prepare-server` does nothing and says so: the Windows app carries no server. Its server is in the release's WSL archive, which the `build-wsl` job of the desktop release workflow builds with `scripts/release/build-wsl-archive.sh`, on every release and build-only run; `autobyteus-server-ts/docker/wsl/check-archive.sh` checks the rejoined archive before it is published.
After staging, the script (and the Docker server package, `Dockerfile.monorepo`) remove the Claude Agent SDK's platform binary packages (`@anthropic-ai/claude-agent-sdk-<platform>`, about 200 MB each) with `scripts/claude-agent-sdk-binary-packaging.mjs`: Claude runs use the user's installed `claude`, and the server always passes its path, so the SDK never loads its own copy. The SDK package `@anthropic-ai/claude-agent-sdk` stays; the step fails the build if it is missing (autobyteus-514).
The web project only calls the server packaging boundary; any shared server-side prerequisites remain owned by `autobyteus-server-ts` rather than being prepared directly from `autobyteus-web`.

Renderer contract packages that Nuxt consumes only while generating the renderer
belong in `devDependencies`, not the Electron production dependency graph. In
particular, `@autobyteus/team-stream-contracts` must remain available as
`workspace:*` for install/typecheck/generation but must not appear in
`dependencies` or be imported by Electron main-process code. Otherwise server
preparation can mistake its workspace link for an Electron runtime module and
try to stage a package outside the web packaging boundary. The web boundary
guard and its integration test enforce the manifest, root-lockfile, and Electron
runtime-import sides of this rule before packaging. A successful package must
leave the installed workspace link unchanged; the builder consumes generated
renderer output rather than materializing that link into the Electron runtime.

For macOS terminal packaging, every `node-pty` `spawn-helper` found under the staged server `node_modules` must be executable before the app is packed. The packaging hooks normalize all matching helper files rather than only one architecture-specific path, because `node-pty` may select `prebuilds/darwin-x64`, `prebuilds/darwin-arm64`, or a build directory depending on the packaged runtime. The runtime guard in `autobyteus-ts/src/tools/terminal/node-pty-bootstrap.ts` still repairs the selected helper at startup, but packaging should ship the selected helper already executable.

`scripts/verify-packaged-terminal-runtime.mjs` is the release-time validator for this invariant. It checks the staged `resources/server` tree and the final `.app/Contents/Resources/server` tree for the target Darwin architecture, verifies that the selected and target `node-pty` helpers are executable, checks Darwin architecture tokens when the `file` tool is available, and runs a real `node-pty` spawn probe when the build host matches the target architecture.

### macOS Signing Policy

macOS release artifacts use an explicit least-privilege signing policy instead of
letting every nested binary inherit the top-level app entitlements.
`build/scripts/macSign.ts` is the `electron-builder` signing adapter, and
`build/scripts/macSigningPolicy.ts` classifies each signing subject:

- the top-level `AutoByteus.app/Contents/MacOS/AutoByteus` executable uses the
  root app entitlement profile in `build/entitlements.mac.plist`;
- Electron helper app executables use narrow helper entitlement plists
  (`build/entitlements.mac.helper*.plist`);
- non-app nested Mach-O code is signed with the hardened runtime but without an
  entitlement payload. This includes Squirrel/ShipIt, framework executables and
  libraries, `.dylib` files, `.node` native modules, and bundled server native
  binaries.

`build/scripts/afterPack.ts` must stay limited to pre-signing resource
normalization such as `node-pty` `spawn-helper` execute bits. Do not reintroduce
server-native codesigning with `build/entitlements.mac.plist` from `afterPack`,
and do not restore `mac.entitlementsInherit` for child code; both patterns can
put app-only entitlements on updater-critical nested binaries.

`scripts/verify-macos-signing-policy.mjs` is the release-time guard for this
invariant. It verifies the signed `.app`, fails if any non-app nested signing
subject carries entitlement keys, explicitly checks Squirrel and ShipIt, and
confirms the root app executable still has the expected root app entitlement
keys. The `Desktop Release` GitHub Actions workflow runs this verifier for both
macOS ARM64 and macOS x64 before uploading artifacts.

For a local signed macOS package, compile the build scripts and run:

```bash
pnpm transpile-build
APP_BUNDLE="$(find electron-dist -path '*/AutoByteus.app' -type d -print -quit)"
node scripts/verify-macos-signing-policy.mjs --app "$APP_BUNDLE"
```

The verifier requires macOS `codesign` and a signed app bundle. Unsigned local
builds are useful for packaging iteration, but they are not release-policy proof.

On Linux packaging, the script validates that server resources match the native Linux target architecture. Linux x64 packages require the Debian OpenSSL engine targets (`debian-openssl-1.1.x` and `debian-openssl-3.0.x`); Linux ARM64 packages require `linux-arm64-openssl-3.0.x`. Unsupported Linux cross-architecture packaging fails before Electron artifacts are emitted. Validation covers:

- packaged CLI engines directory (`@prisma/engines`)
- packaged Prisma Client runtime directory (`.prisma/client`)

---

## Auto-Update Delivery

Auto-updates are powered by `electron-updater` in the main process via `electron/updater/appUpdater.ts`.

### Runtime Behavior

- `AppUpdater` implements `AppUpdateController`. Isolated (`e2e`) launches register `DisabledAppUpdater` instead, which reports `status: 'disabled'`, unless the launch names a test update feed (see [Updates in isolated launches](#updates-in-isolated-launches)).
- Automatic checks (at launch and periodically, see [Automatic App Checks](#automatic-app-checks)) run only for packaged apps (dev/unpackaged mode is skipped).
- Renderer windows receive normalized updater state via IPC channel `app-update-state`.
- Manual check entrypoint is exposed in `Settings > Updates` (canonical UI location).
- User actions from UI trigger IPC handlers:
  - `app-update:check`
  - `app-update:download`
  - `app-update:install`
  - `app-update:set-channel`
  - `app-update:mark-notification-read`, `app-update:clear-notification` (the
    Notification Center's intents; both return `AppUpdateState`)
  - `app-update:set-auto-check` (`{ enabled, intervalMinutes }`; returns
    `AppUpdateState`)
  - `app-update:set-automatic` (a boolean; returns
    `AppUpdateAutomaticChangeResult`, see [Automatic App Updates](#automatic-app-updates))
- The handlers are registered by `electron/updater/appUpdateIpc.ts`.
- Nothing downloads by itself (`autoDownload = false`) unless the user turned on
  **Update automatically** ([Automatic App Updates](#automatic-app-updates)). An
  available update is announced only in the Notification Center (the
  self-opening card is gone).

### Automatic App Checks

`electron/updater/appUpdateCheckSchedule.ts` (`AppUpdateCheckSchedule`) is the
one owner of the app's automatic update checks; `AppUpdater.startAutoCheck()`
only starts it.

- Its setting is `userData/app-update-checks.json`
  (`{ enabled, intervalMinutes }`, default on and 60 minutes, 15 to 1440
  minutes), read and written only through
  `electron/updater/appUpdateCheckSettingsStore.ts`. A missing, unreadable or
  invalid file reads as the default.
- When on, it checks 8 s after start (`startup`), then one interval after the
  previous check (`periodic`). It skips a check, and tries again an interval
  later, while an app update is checking, downloading, downloaded (staged) or
  installing (`AppUpdater.isBusy()`), or while `net.isOnline()` says the
  machine is offline. When off, no automatic request is made; Check for Updates
  still works.
- `app-update:set-auto-check` goes to the schedule: it validates, saves, re-arms
  from the last check and tells its one listener, through which `AppUpdater`
  publishes `AppUpdateState.autoCheck`. `AppUpdater` never writes the setting or
  re-arms the timer. `DisabledAppUpdater` reports `autoCheck: null` and starts
  nothing.
- A failed `startup` or `periodic` check is quiet in the renderer
  (`errorOperation` `startup-check` / `periodic-check`,
  `isQuietBackgroundAppUpdateError`); Settings → Updates shows it.
- `checkedAt` marks a finished check (its result or its failure), not its start.
- A periodic check that finds an update only announces it: nothing downloads
  or installs without the user's press, unless **Update automatically** is on.

### Automatic App Updates

"Update automatically" for the app (autobyteus-356) is kept by the desktop in
`userData/app-update-automatic.json` (`{ enabled }`, off by default; missing or
invalid reads as off; atomic writes; `appUpdateAutomaticStore.ts`). No server,
GraphQL, REST route or agent tool reads or writes it.

Managed Ubuntu stages signed updates through its writer, not the native
installer. With a restart-capable launcher, automatic activation starts as soon as the
eligible stage is verified. It uses the existing graceful server stop and restart
notice, even during agent work. An ordinary quit stays closed. Without a restart channel the app
cannot reopen itself. See [managed desktop updates](linux-managed-desktop.md#files-and-updates).

For the native automatic install path (macOS, Windows and portable Linux):

- `AppUpdateAutomaticPolicy` (`appUpdateAutomaticPolicy.ts`) owns the sequence and
  calls the same `downloadUpdate()` and `installUpdateAndRestart()` a click runs. A
  version any check finds downloads. The switch is read at each event: turned off
  during a download, nothing installs (the staged update still installs on quit, as
  today). Turning it on continues an update that is `available` or `downloaded`.
- **As soon as the download is done.** Not on macOS: `update-downloaded` installs at
  once. On macOS electron-updater reports the download before Squirrel has fetched,
  unpacked and verified its copy (about 36 s idle, over 60 s on a busy machine), and a
  native refusal arrives only then. So `AppUpdateInstallReadiness` waits for Electron's
  own `update-downloaded` (every electron-updater report, also a cached re-emit, resets
  it), and nothing stops until then. During this one wait, bounded at 15 minutes, the
  app and its server keep working, the status stays `downloaded`,
  `AppUpdateState.automaticInstallPreparing` is true, and no check or download runs (the
  check button is disabled). The row's Install click still works: it ends the wait and
  follows the manual path.
- **The wait's failures** stop nothing and run no recovery; they record an `install`
  failure, which blocks the version. Any updater `error` during the wait is the
  system updater's refusal: the state is `install-preparation`, `updateStaged` is false
  (Squirrel holds nothing, so automatic checks run again and a newer version is tried),
  and the rest of that refusal (a second `error`, the rejected download) only logs. The
  bound keeps status `downloaded` and the stage, because Squirrel may still finish.
- A version already staged and ready, with a later check at `available`, installs with
  no second native fetch.
- `AppUpdateAutomaticRun` (`appUpdateAutomaticRun.ts`) keeps the run: a failed
  automatic download (the `error` event or a rejected download while the
  download runs) is recorded once and tried again at the next check; it never replaces
  an install failure of that version. An automatic install is recorded only when it
  was accepted (`automatic: { version }` in `app-update-notification.json`). It has
  failed when the install throws, the updater reports an `error` during the install,
  or the app does not quit within 60 s (`before-quit` clears the bound). It is then
  recorded once as an install failure, which blocks that version (`blocksAutomatic`;
  also for the rest of the process once its install was requested).
  `AppUpdateInstallAttempt` (`appUpdateInstallAttempt.ts`) settles first: a failure
  before the preparation started cancels the install; a failure during or after it
  waits for the preparation and skips `quitAndInstall`, and then
  `recoverAfterFailedInstall` runs: `ElectronApplication` relaunches this version
  (`app.relaunch()`, `app.exit(0)`) only when the server process is gone; otherwise the
  app stays open with the failure row. The automatic path records plain reasons, never
  raw system text.
- After the restart, the record's reconcile marks the notification handled
  with `outcome: 'AUTO_UPDATED'` (unread) when the app runs the version, or
  records an install failure when it still runs the old one. The Notification
  Center reads `outcome` and `outcomeReason`.
- `DisabledAppUpdater` refuses the switch (`accepted: false`) and reports
  `automaticUpdate: false`.

### Automatic Node Updates

`electron/nodeAutoUpdate/` (autobyteus-356) updates each remote Docker node
whose registry entry has `autoUpdate: true` to this desktop's version, in the
main process, so it runs with no window open. Packaged builds only.

- `NodeAutoUpdater` runs a pass 2 minutes after the start and then every 60
  minutes (never overlapping, nodes one after another), and checks at once a
  node whose switch turns on. Each node is asked `GET /rest/node-update?target=V`
  through `nodeUpdateClient.ts` (C1, 10 s timeout).
- `decideNodeAutoUpdate` requests `POST { version: V }` only when the node can
  update in place, `target.relation` is `newer`, no update runs, nothing blocks
  it, and it has no pending or failed attempt at V (one attempt per version per
  node). Only a 202 is an attempt; a 409, a network error or a timeout changes
  nothing and the next pass tries again.
- An accepted update is followed every 10 s for up to 15 minutes, on its own
  timer, and reconciled: `AUTO_UPDATED` when the node runs V with no update
  running or its update succeeded; `AUTO_FAILED` with the node's reason when
  it failed or was refused; `AUTO_FAILED` "The node did not finish the update."
  30 minutes after the request with no update running.
- A failure that the node has passed is dropped (autobyteus-412,
  `isSupersededFailure`): an `AUTO_FAILED` entry for V is removed when the node
  answers `?target=V` with `relation` `same` or `older` and no update running,
  whichever route updated it (the card's "Update to V", `autobyteus-docker
  update`, a new image). It is not counted as "Updated automatically". A pass
  applies the rule first, so it clears a failure for its own V; a failure for
  an earlier version is cleared by the card's recheck. A failure for V stays
  while the node is older than V, and V is still not requested again.
- The recheck: when a node card in a window has a new answer from its node and
  the entry is `AUTO_FAILED`, the window sends `node-auto-update:recheck` with
  the entry ID. `NodeAutoUpdater.recheckFailure` asks the node itself about the
  failed version (through the entry's `baseUrl`, switch on or off) and removes
  the entry only when the rule holds for the entry as it is after the answer.
  It holds the node's per-node guard while it waits, so a pass skips that node
  meanwhile, and it never requests an update. The window sends only the ID and
  decides nothing.
- Outcomes are kept in `userData/node-auto-updates.json` (tolerant read, atomic
  writes, entries of removed nodes dropped) and reach windows through
  `node-auto-update:get-state`, `node-auto-update:mark-read` and the broadcast
  `node-auto-update:changed`.

### App Update Notification

`electron/updater/appUpdateNotificationRecord.ts` keeps the app's update
notification in `userData/app-update-notification.json`
(`{ version, fromVersion, foundAt, read, handledVersion, handledAt }`; tolerant
read, atomic write) and `AppUpdater` sends it as `AppUpdateState.notification`:

- `update-available` creates a waiting, unread record for the version, or
  replaces it when the version is newer.
- At start, a waiting record becomes handled when the app runs another version
  than when the update was found ("Updated to …").
- `update-not-available` removes a waiting record (nothing was updated and the
  version is no longer offered, for example after turning Beta off).
- `mark-notification-read` marks a waiting record read; `clear-notification`
  removes a handled one. A waiting record is never dismissed.
- `releasePageUrl` is `https://github.com/<owner>/<repo>/releases/tag/v<version>`
  from the packaged `app-update.yml` (`electron/updater/appReleasePage.ts`);
  `null` under an e2e test feed.
- After a restart the record exists before this process has seen the update:
  Download first runs a manual check and downloads only if the update is
  available again; otherwise the check's result is shown.

### Update Channel (Stable / Beta)

- `Settings > Updates` has a "Receive beta updates" switch, off by default.
  The value is saved locally in `userData/app-update-channel.v1.json`
  (`{ "channel": "stable" | "beta" }`) by `electron/updater/appUpdateChannelStore.ts`.
  A missing, unreadable or invalid file means `stable`. The value is never sent
  to a server.
- `AppUpdater` applies the channel before **every** check:
  `autoUpdater.allowPrerelease = channel === 'beta'` and
  `autoUpdater.allowDowngrade = false`. Never set `autoUpdater.channel`: its
  setter forces `allowDowngrade = true`.
- Stable installs read only GitHub `/releases/latest`, which excludes
  pre-releases. This also protects older installs that predate the switch.
  Beta installs take the newest entry in the releases feed, beta or stable.
- `app-update:set-channel` returns `{ accepted, persisted, state }`:
  - It is refused (`accepted: false`) for an invalid value, or when
    `isAppUpdateChannelLocked(state)` (in `shared/appUpdateTypes.ts`) is
    true. That means the status is `checking`, `downloading` or
    `installing`, or `updateStaged` is true.
  - `updateStaged` becomes `true` on `update-downloaded` and stays true
    until the app restarts. A staged update installs on quit, and a later
    manual or failed check does not unstage it, so the lock cannot key on
    the transient `downloaded` status.
  - The About switch is disabled on the same rule. While `updateStaged` is
    true, whatever the status, a hint asks the user to install or restart
    first.
  - Accepted limitation: if a replacement download fails after an earlier
    update was staged, the switch stays locked until restart.
  - Otherwise the value is saved and applied. If the save fails, the channel
    still applies for this session, `persisted` is `false`, and the renderer
    shows a save-failed toast.
  - Packaged apps then re-check when idle, `no-update`, `available` or
    `error`, so an offer from the previous channel is replaced.
- Turning Beta off never downgrades. The install stays on its current version
  until a newer stable release exists.
- `AppUpdateState.currentVersionIsPrerelease` drives the Beta badge next to
  the version in the About card.

### Updater Error Safety

`electron/updater/appUpdater.ts` is the only boundary that should inspect raw
`electron-updater` failures. It classifies failures before broadcasting renderer
state and keeps dependency diagnostics in the Electron main log instead of in
normal UI.

Renderer-visible update state must stay safe for display:

- `shared/appUpdateTypes.ts` carries `errorKind` and `errorOperation`.
- The renderer contract must not reintroduce a raw `error` / provider-message
  field for normal UI, Settings, or toast copy.
- `utils/appUpdateErrorDisplay.ts` maps `errorKind` to localized Settings and
  toast messages.
- `stores/appUpdateStore.ts` raises no toast for any startup-check or
  periodic-check failure (a check the user did not start stays quiet; Settings
  → Updates shows the error), while manual checks and download/install failures
  still show concise recovery copy.
- Raw provider details such as `net::ERR_*`, `ERR_UPDATER_*`, provider URLs,
  YAML, stack traces, or file lists belong in the Electron main log with
  classification context, not in user-facing renderer text.

Current safe error categories are:

- `network` — transient connection/server reachability failures.
- `release-preparing` — the latest GitHub release is visible but required
  desktop updater metadata/assets are not available yet.
- `metadata` — update metadata/package information is incomplete or invalid.
- `download` — an available update could not be downloaded.
- `install` — a downloaded update could not be applied/restarted.
- `unavailable` — update actions are unavailable in the current runtime.
- `unknown` — fallback safe copy for unrecognized updater failures.

### Provider Configuration

- Build-time publish metadata is generated in `build/scripts/build.ts`.
- Provider is GitHub Releases only.
- Optional override:
  - `AUTOBYTEUS_UPDATER_REPOSITORY` (`owner/repo`) when repository auto-detection is not available.

### Release Asset Requirements

For updater compatibility, published release assets must include:

- Linux:
  - x64: `*linux-x64*.AppImage`, `latest-linux.yml`
  - ARM64: `*linux-arm64*.AppImage`, `latest-linux-arm64.yml`
  - AppImage blockmaps are embedded in the AppImage and represented by numeric
    `blockMapSize` entries in `latest-linux*.yml`; standalone Linux
    `*.AppImage.blockmap` files are not release assets.
- macOS:
  - `*.dmg`, `*.dmg.blockmap`
  - `*.zip`, `*.zip.blockmap`
  - `latest-mac.yml`

- Windows:
  - `*.exe`, `latest.yml`
  - `autobyteus-wsl-<version>-x64.json` and every part it lists
    (`autobyteus-wsl-<version>-x64.tar.gz.001`, …, each at most
    1,900,000,000 bytes); the installed app needs them at its first start

The desktop release workflow (`.github/workflows/release-desktop.yml`) is aligned to upload these files.

### Release-Preparation Window

The repository uses multiple `v*` tag-triggered release workflows that publish
different asset families to the same GitHub Release. During a release, the
GitHub Release can become visible before the Desktop Release workflow has
uploaded every desktop updater asset and metadata file listed above. A packaged
app that checks for updates during that window can receive missing
`latest-mac.yml`, `latest-linux.yml`, `latest-linux-arm64.yml`, `latest.yml`, or asset-not-found provider
errors even though the final release will become complete after the desktop
workflow finishes. The desktop workflow uploads the four `latest*.yml` updater
files last, only after both architectures' server packages are on the release
(autobyteus-412), so desktops are offered a version only once its nodes can
update to it. For a release, that window therefore lasts until the Server Docker
Release has uploaded its packages (RELEASE.md, Watching The Rollout).

App-side behavior for that condition is intentionally `release-preparing`: show
calm retry guidance such as "The latest update is still being prepared on
GitHub. Try again in a few minutes," suppress startup/background noise, and
preserve the raw provider diagnostic in Electron logs for troubleshooting.

Release workflow orchestration that prevents public/latest GitHub Releases from
appearing before desktop updater assets are ready is a separate release-process
follow-up. Do not work around the deployment window by exposing raw updater
diagnostics in renderer state or UI.

### Fixed-DMG Recovery After Broken macOS Updaters

If an already-installed macOS app has Squirrel or ShipIt signed with app-level
entitlement keys, macOS can block that installed source app before it can apply a
future update. The durable recovery path is to install a fixed DMG once, replacing
the source app with a corrected signing layout. After that manual fixed-DMG
install, future auto-updates can run from a source app whose updater helpers are
signed without entitlement keys.

Do not try to repair this class of failure in renderer UI or updater runtime code:
`electron/updater/appUpdater.ts` should continue to classify install failures and
log diagnostics, while release engineering provides a fixed signed DMG and the
manual-install recovery instruction.

---

## Server Resource Packaging

On macOS and Linux the bundled server is located at `resources/server/` and includes (the Windows package has none):

| File/Directory       | Purpose                                   |
| -------------------- | ----------------------------------------- |
| `dist/`              | Compiled Node.js server output            |
| `prisma/`            | Prisma schema + migrations                |
| `node_modules/`      | Production dependencies (incl. prisma)   |
| `package.json`       | Server package metadata                   |
| `.env`               | Default environment configuration         |
| `download/`          | Pre-packaged downloadable assets (optional) |

On macOS, the packaged server's `node_modules` includes `node-pty` native binaries and `spawn-helper` files. Keep `prepare-server`, `afterPack`, and `verify-packaged-terminal-runtime.mjs` aligned so the helper adjacent to the `node-pty` native module selected for the packaged architecture is present, executable, and architecture-compatible in both the staged resources and final `.app` resources.

At runtime, the server:

1. Runs on the active launch-profile port: production uses `29695`; explicit
   E2E uses its required non-default port
2. Stores data in the active launch-profile server-data directory: production
   uses `~/.autobyteus/server-data/`; E2E uses `<isolated-root>/server-data/`
3. Runs the normal Prisma/vault/app-data startup sequence before provider
   consumers
4. Provides endpoints: `/graphql`, `/rest`, `/transcribe`

For one-time migration of an existing SQLite DB into `server-data`, use:

```bash
scripts/migrate-legacy-db.sh --from /path/to/production.db --to ~/.autobyteus/server-data
```

---

## Utilities

### Embedded Server Config (`shared/embeddedServerConfig.ts`)

- Defines the stable production embedded-server loopback host and port defaults
- Provides shared production HTTP/WS defaults; an active E2E endpoint comes
  from the resolved main-process profile and is not synthesized by renderer code

### Shell Environment (`shellEnv.ts`)

- `getLoginShellPath()` - Inherits PATH from user's login shell
- Essential for macOS/Linux where GUI apps have minimal PATH
- Supports both bash and zsh
- Embedded-server and terminal launchers preserve their established inherited
  environment/runtime-discriminator behavior. That continuity is required for
  account-backed tools and packaged Node-mode helpers; it is not a
  child-process isolation boundary. Secret Management's `LOCAL_HARDENED` claim
  is limited to vault/file-root/value-safe custody.

### Logger (`logger.ts`)

- Writes to both console and the active profile log path: production uses
  `~/.autobyteus/logs/app.log`; E2E uses `<isolated-root>/logs/app.log`
- Overwrites log on each app start
- Methods: `debug()`, `info()`, `warn()`, `error()`

---

## Data Directories

### Production Profile

| Directory                             | Purpose                                               |
| ------------------------------------- | ----------------------------------------------------- |
| `~/.autobyteus/`                      | Canonical AutoByteus desktop data root                |
| `~/.autobyteus/server-data/`          | Server runtime data                                   |
| `~/.autobyteus/server-data/extensions/` | The node's extensions: `state.json`, and per extension its package, data and log |
| `~/.autobyteus/server-data/extensions/voice-input/data/` | Voice Input settings (may include a key); optional Built-in runtime and speech model |
| `~/.autobyteus/server-data/db/`       | SQLite databases                                      |
| `~/.autobyteus/server-data/logs/`     | Server logs                                           |
| `~/.autobyteus/server-data/download/` | Downloaded assets                                     |

Where:

- **Linux**: `~/.autobyteus/`
- **macOS**: `~/.autobyteus/`
- **Windows**: the server data is inside the app's WSL Linux, in `/home/autobyteus/data`. `%USERPROFILE%\.autobyteus\` still holds the desktop's logs, and in `server-data` any data of a native Windows AutoByteus from before autobyteus-792, which the app neither moves nor deletes

Electron/Chromium production `userData` remains in the normal product-named OS
application-data directory. Existing production state is directly usable; this
launch-profile change does not relocate or migrate it.

### E2E Profile

For `AUTOBYTEUS_ELECTRON_DATA_ROOT=<isolated-root>`, the application creates
only these verified descendants of the already-authorized root:

| Directory | Purpose |
| --- | --- |
| `<isolated-root>/server-data/` | Backend database, config, logs, downloads, memory, skills, extensions, and workspaces |
| `<isolated-root>/logs/` | Electron main-process logs |
| `<isolated-root>/browser-artifacts/` | Application-owned browser artifacts |
| `<isolated-root>/electron/user-data/` | Chromium profile, registry, local storage, cookies, caches, and persistent partitions |
| `<isolated-root>/electron/session-data/` | Electron session data |
| `<isolated-root>/electron/crash-dumps/` | Crash diagnostics |
| `<isolated-root>/electron/downloads/` | Electron downloads |

### Packaged E2E Launch Profile

The production profile is selected when no E2E-only values are present. The
explicit E2E profile requires all three process environment values:

```text
AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE=e2e
AUTOBYTEUS_ELECTRON_SERVER_PORT=<1024..65535, except 29695>
AUTOBYTEUS_ELECTRON_DATA_ROOT=<existing absolute safe directory>
```

The selected root must already exist, must not be a symlink or filesystem root,
and must not overlap the canonical AutoByteus root or an Electron production
profile/log root. Supplying only a port/root, selecting the production port,
using a relative or missing root, or choosing an occupied listener fails closed
before stateful startup. The backend keeps its current listener-bind policy;
Electron and renderer clients use `127.0.0.1:<selected-port>`. E2E mode disables
automatic update checks, downloads, and install-on-quit side effects, while the
production updater remains unchanged. One optional e2e-only value points the
updater at a local test feed instead (rejected in the production profile):

```text
AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL=http://127.0.0.1:<port>[/path] (or http://localhost:<port>)
```

Do not persist these values in repository or production-data `.env` files, bake
them into Nuxt/electron-builder output, or create an alternate app/product name.
The supported caller is the process-neutral preparation boundary:

```bash
# Build a host-native package, allocate port/root, launch directly, wait, clean up.
pnpm test:e2e:electron --adapter direct

# Use Playwright as the process adapter.
pnpm test:e2e:electron --adapter playwright

# Reuse one exact current-worktree artifact and a caller-owned existing root.
pnpm test:e2e:electron \
  --skip-build \
  --adapter playwright \
  --executable /absolute/path/to/AutoByteus \
  --port 31001 \
  --data-root /absolute/path/to/existing-safe-e2e-root

# Run the durable five-scenario packaged isolation probe and record evidence.
pnpm test:e2e:electron:isolation \
  --skip-build \
  --executable /absolute/path/to/AutoByteus \
  --output-dir test-results/electron-launch-profile
```

On Windows an E2E launch gets a distribution of its own,
`AutoByteus-E2E-<hash of its data root>`, inside that root, so it never touches
`AutoByteus` (`electron/launch-profile/windowsDistribution.ts`).

`prepareElectronE2ELaunch()` builds by default or reuses the selected exact
artifact, chooses or validates a non-default port, and creates a unique safe
temporary root when the caller does not provide one. It returns one single-use
prepared resource consumed unchanged by either the direct or Playwright adapter.
The desktop launch environment (`buildIsolatedLaunchEnvironment`) gives the
Electron main only the isolated baseline from the caller (the same list as the
isolated server, `electron/server/isolatedBaselineEnv.json`) and the test-vault
selector, then caller-supplied extras, then the three isolation keys
(autobyteus-623). The live app's database, data and memory roots, settings,
provider keys and an inherited `ELECTRON_RUN_AS_NODE` (which would make the
binary run as plain Node) never reach it. The protected production paths an e2e
data root must not overlap are `protectedProductionPaths` (`.autobyteus` and the
platform's application and log folders) under `HOME` and under the account's
real home from the OS account record, so a scratch `HOME` does not unprotect the
real data. Before the app is ready the e2e profile keeps the app away from the
OS secret store (`applyE2ESecretStoreIsolation`): `use-mock-keychain` on macOS
(the installed app and a local build share the "Safe Storage" keychain item's
name), `password-store=basic` on Linux; Windows needs none (DPAPI is bound to the
user and the data folder).
The shared launch mechanics (environment overlay, ports, executable resolution,
process-group control) live in `scripts/electron-launch/` and are used by both
this harness and the `isolated-app` lifecycle.

#### Isolated server environment

`buildServerProcessEnv` (`electron/server/serverRuntimeEnv.ts`) is the only
place that composes the embedded server's environment. `ElectronApplication`
maps the launch profile to a policy:

- `production` → `inherit-caller`: the complete caller environment, exactly as
  before, plus the Electron-owned values below.
- `e2e` → `isolated-baseline`: only the variables in
  `ISOLATED_SERVER_BASELINE_ENV_NAMES` plus every `LC_*` (one list,
  `isolatedBaselineEnv.json`). These are OS/user identity, locale, terminal,
  temp directories, proxies and certificates, display/session buses (with
  `XAUTHORITY`, the X display's credential),
  `CODEX_HOME` and `CLAUDE_CONFIG_DIR` (so a launcher can point the agent CLIs at
  scratch folders), and Windows system paths, matched case-insensitively.

Both add the Electron-owned values: login-shell `PATH` when available,
`ELECTRON_RUN_AS_NODE=1`, `AUTOBYTEUS_SERVER_HOST` and the browser-bridge
runtime overrides, then, last so that no inherited or
override value changes it, `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1` (the server is
the desktop's own node, the only one that checks and updates the installed agent
runtimes; see the server's `update_notifications.md`). The server's own port
travels only as its `--port` argument; the composer does not also set generic
`PORT`/`SERVER_PORT`, because every agent runtime and tool shell this process
spawns would inherit them and could bind their own programs to the backend's
port. In `e2e` mode, production
`AUTOBYTEUS_*`, `DB_NAME`, provider keys and runtime settings that a caller
inherited (for example an agent shell inside AutoByteus) therefore never reach
the isolated server. Its settings come from its own data root's `.env`.
For provider tests the launcher forwards `AUTOBYTEUS_TEST_VAULT`, the test
sharing node's HTTPS address. The server uses the test caller's owner-only
access file; the address carries no key. The key source is read-only
([TESTING.md](../../TESTING.md#test-vault)).
If a server feature needs another
system variable in isolated mode, add it to the baseline list; never spread
`process.env` in a platform manager.

The server's data folder is its `--data-dir`, and the server derives its
database, memory and logs from it (autobyteus-623). The desktop passes no
location setting, and it drops inherited `DATABASE_URL`, `DB_TYPE`,
`AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR` and `AUTOBYTEUS_LOG_DIR` in both
policies. A new data folder's `.env` (`AppDataService`) holds `APP_ENV`,
`LOG_LEVEL` and `AUTOBYTEUS_SERVER_HOST`.

#### Updates in isolated launches

Every launch registers one `AppUpdateController` for the `app-update:*` IPC
contract. Production uses `AppUpdater`. The `e2e` profile uses
`DisabledAppUpdater`, which answers with `status: 'disabled'`, refuses download,
install and channel changes, and never checks. The renderer shows no app update
and no toast. Settings → Updates shows a neutral "turned off" line without
update controls.

With `AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL` (set by
`pnpm isolated-app start --test-update-feed <url>`), the e2e profile uses
`AppUpdater` with `setFeedURL({ provider: 'generic', url })`: the startup check
runs against that feed, and the app update notification, Download and Install
work as in production. The release page link is omitted under the test feed.

#### Agent lifecycle (`pnpm isolated-app`) and the control port

`scripts/isolated-app/` provides the long-lived agent lifecycle
(`start|list|stop|restart`, JSON output) on top of the same launch mechanics.
It launches the app detached as its own process group with
`--remote-debugging-port=<control port>` (a free port unless `--control-port`
is given; Chromium binds it to `127.0.0.1`), `--disable-backgrounding-occluded-windows`,
`--disable-renderer-backgrounding` and an identity marker switch. It records
the instance under `<OS temp dir>/autobyteus-isolated-app/`, verifies identity
before signalling, and deletes only the data roots it created. The control
port exists only for instances started this way; production launches never
open one. See [isolated app instances](../../docs/isolated-app-instances.md).

Every desktop build ships the isolated-launch capability marker
`build/isolated-launch/isolated-launch.json` (`{"isolatedLaunchContract": 1}`)
via `extraResources` to `<resources>/isolated-launch.json`. That is
`Contents/Resources/` on macOS and `resources/` in Linux unpacked output and
inside the AppImage. `start` and `restart` read it before any port, data-root or
spawn work and refuse builds without a contract of at least 1
(`APP_ISOLATION_UNSUPPORTED`). A packed AppImage is detected by suffix or its
type-2 magic without being executed and must be extracted first
(`APPIMAGE_EXTRACTION_REQUIRED`). Bump the contract when the isolated launch
gains something the launcher must rely on
(`build/scripts/isolatedLaunchMarker.ts`,
`scripts/electron-launch/appExecutable.mjs`). The E2E harness does not check
the marker.

Cleanup is process-identity based. The adapter first requests graceful shutdown,
then confirms the entire owned process group/tree and may target only that same
tree if escalation is needed. A preparation-owned temporary root is removed
only after affirmative whole-tree completion; a caller-provided root is retained.
Selected-port availability after shutdown is diagnostic only: it does not
identify an owner, authorize a signal, or veto disposal of an otherwise-owned
root. Never replace this contract with product-name or port-based process killing.

Deterministic Windows process-history and `taskkill` contracts are covered in
the repository, but a real supported Windows-host CIM/`taskkill` run is still a
platform validation responsibility rather than an inferred pass.

### Voice Input Extension

- Voice Input 2.0 is a node extension, not part of the desktop installer. The node's Extension Manager
  installs it from the signed catalog and runs its server part (see [Extensions](../../autobyteus-server-ts/docs/modules/extensions.md#voice-input)).
- Every desktop window dictates through this computer's own node, even when viewing another node. Only the
  own node's card shows the renderer's microphone choice and Test. Another node's card configures dictation
  for phones connected to that node, not this desktop's microphone.
- In Settings → Extensions, Install downloads the package without a model. The owner chooses:
  - **Built-in**: prepare the local transcription server and model (up to 1.8 GB once). The extension pins
    a runtime version from `AutoByteus/autobyteus-voice-runtime` and checks the bundle against the manifest.
    The listener is local unless the owner enables sharing. Sharing requires a key, even locally.
  - **Other server**: send recordings to the configured endpoint instead. This also works on Linux ARM64,
    which has no Built-in option. A failure never switches the destination.
- Turning Voice Input off stops its server without deleting the download. Update from 1.0.0 keeps the enabled
  state, language and installed model, choosing Built-in with sharing off. Remove deletes the extension's
  settings and downloads, not the microphone selection in the renderer's `localStorage`.
- The old desktop-only install in `~/.autobyteus/extensions` is deleted once, in the background, at the first start
  after the update (the sealed client-data step `remove-desktop-voice-input-install`); Voice Input then shows Not installed
  and is installed again from its card.
- The published runtime release stays lightweight:
  - release assets include platform runtime bundles plus `voice-input-runtime-manifest.json`
  - bilingual model archives are not published as release assets
- Built-in backend policy (model downloaded when preparing Built-in):
  - macOS arm64 uses the MLX worker bundle
  - macOS x64, Linux x64, and Windows x64 use the `faster-whisper` worker bundle
  - a Windows desktop's own node runs in WSL, so it installs the Linux x64 build

#### Capture Startup And Ownership

The renderer's `voiceInputStore` owns one shared capture lifecycle for composer,
Project description, Project Task draft, an application page's chat (autobyteus-39) and Settings test controls:

- activation sets isStarting synchronously before permission, device,
  getUserMedia, AudioContext or AudioWorklet initialization. Pending resources
  remain local until the same attempt and destination are current; denial,
  startup failure, cancellation and unmount dispose partially acquired capture;
- recordingSource distinguishes composer, project-description, project-task, application-chat and
  settings-test. Composer/Project/Task/application callers supply a VoiceTranscriptTarget with key, isCurrent and
  appendTranscript. useComposerVoiceTarget adapts the actual composer context;
  ProjectEditor and the Task draft each own their editable text; `useApplicationDictation` holds an application
  dictation's words until they are posted to its page. No active-AgentContext lookup, fake run
  identity, auto-save/run launch or automatic audio attachment is involved;
- each mounted useComposerVoiceTarget owns one current destination lifetime.
  An eligible exact context object under the same node binding revision retains
  the same sink object and key even when Team publications recreate presentation
  wrappers. Background updates alone must not cancel startup, recording, audio
  flush or pending transcription. The key is not a run ID or a per-render ID;
- an observed null/read-only target, exact context replacement (even with the
  same run ID), node rebinding or unmount retires that lifetime. Returning to a
  previously observed destination creates a new sink; retired sinks cannot
  become current again. Separate mounted owners have separate keys;
- generic `components/voiceInput/VoiceInputButton.vue` cancels only the matching
  target on replacement/unmount. `cancelOperationForTarget(key)` cannot cancel
  another destination. Settings uses source-scoped cancellation without a text
  sink. Source cancellation can invalidate a matching pending transcription too;
- `disposeCapture()` releases streams/worklet/context without invalidating the
  operation generation. Stop can release capture before the transcription request
  to the embedded node and still deliver to a current target. It is not interchangeable with cleanup;
- cancellation/cleanup increments the generation, clears the text sink and
  settles a pending audio flush. An already dispatched, uncancellable transcription
  request remains globally busy until its finally block settles; late text/error is ignored.
  This avoids starting competing capture while pretending the worker stopped.

Unavailable browser/extension/device capability leaves typed and file authoring
usable, without sample-transcript fallback. Transcribed text remains editable
and requires explicit Task Save/composer Send. Capture/fake-extension repository
fixtures prove these contracts, not real microphone permissions, official worker
installation or live transcription capability.

Extension HTTP test fixtures should build one immutable archive before
listening and serve the captured bytes whose SHA appears in the catalog entry or runtime manifest. Do not
regenerate archives per request, retry checksum failures or weaken verification.
Synthetic archive-timestamp hazards are not proof of an actual installed failure.

These destination/resource rules do not change runtime release assets, local
model policy, the `transcribe` action's result shape or the extension's saved settings. See
[Projects](projects.md#optional-local-voice-destination) for Project/Task authoring scope
and the [composer voice lifetime regression](../tests/e2e/extensions/composer-voice-lifetime-probe.mjs)
for repeatable renderer/native-browser coverage and its evidence limits.

## Related Documentation

- **[System Architecture](../ARCHITECTURE.md)**: High-level overview of the system including the Electron integration.
- **[Settings](./settings.md)**: Server status and logs can be monitored via the Settings page.
