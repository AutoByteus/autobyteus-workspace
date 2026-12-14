# Design spec — autobyteus-840, part 1 (FU-792-14: "Restart now")

- Basis: requirements-doc.md part 1 (Approved), investigation P-1…P-3. Authorities read: as in the investigation notes, DESIGN.md.
- Classification: **task_size Small, architectural_risk Low.** Evidence: two Electron files and one component, no contract or data change, the cause measured (P-1). Escalation trigger: any change to C-W5's message shape or to the setup's step order.

## Current path and cause

`WindowsFirstStartView.vue` "Restart now" → `windowsSetupStore.act('restartNow')` → IPC `windows-setup:act` → `WindowsSetup.act` (`windowsSetup.ts:139-141`) → `WslHost.run('shutdown.exe', ['/r','/t','0'])` → `execFile` with `environment()` (`wslHost.ts:13-20`), which lacks `COMPUTERNAME` → exit 203 → the rejection reaches the renderer as "Error invoking remote method".

## Changes

1. **`autobyteus-web/electron/windows/wslHost.ts` `environment()`:** add `COMPUTERNAME` from `process.env`, with a comment: `shutdown.exe` exits 203 without it (P-1). It is not added to `WSLENV`, so the Linux does not get it. Owner unchanged: `WslHost` is the only place Windows programs are started.
2. **`autobyteus-web/electron/windows/windowsSetup.ts` `act('restartNow')`:** catch a failed restart call. Log it, keep `RESTART_PENDING`, and set its `failure.detail` to the command's error text (the existing `{ code, detail }` shape of `WindowsSetupState.failure`; C-W5 unchanged). `act` then returns the state instead of throwing. A repeated click retries.
3. **`autobyteus-web/components/windowsSetup/WindowsFirstStartView.vue`:** under `RESTART_PENDING`, when `failure.detail` is set, show `windowsFirstStart.restartFailed` above the buttons and a Copy details button (the existing `emit('copy', failure.detail)` pattern of the same screen). Restart now and Later stay.
4. **`localization/messages/{en,zh-CN}/windowsSetup.ts`:** `windowsFirstStart.restartFailed`: "Windows did not restart. Restart your PC from the Start menu; AutoByteus continues after you sign in." / "Windows 未能重新启动。请从“开始”菜单重新启动电脑；登录后 AutoByteus 会继续。" (DEC-2).

## Tests

- `wslHost.spec.ts`: `run`'s environment carries `COMPUTERNAME` (and still no `WSLENV` entry for it).
- `windowsSetup.spec.ts`: `restartNow` while `RESTART_PENDING` calls `shutdown.exe /r /t 0`; a rejected call does not throw, keeps `RESTART_PENDING` and sets `detail`; outside `RESTART_PENDING` nothing runs (existing).
- A component test of the view: the line and Copy details appear only with `detail`.
- On a real Windows PC (API/E2E, AC-1): `WslHost.run('shutdown.exe', ['/r','/t','600'])` from the built Electron main code in the user's unelevated session returns 0, then `shutdown /a`; the full click-and-restart is checked in the next beta's first start with WSL off (FU-792-11's step 2).

## Change scope

Modifies only the four files above and their tests. Leaves alone: the RunOnce entry, the WSL install step, the other setup steps, `windows-setup:act`'s contract. Follow-ups: none new.

# Part 2 — the black desktop after each start (840-F3)

- Basis: requirements-doc.md part 2 (UC-2, REQ-4…6, AC-4…6; Approved, SR-002); investigation P-5…P-7; DEC-5. Authorities read: design-principles.md, DESIGN.md, 792's design-spec (the WSL layer, DS-B2, CR-9, CR-12).
- Classification: **task_size Small, architectural_risk Low.** Evidence: the WSL image only (one new 10-line script, the build's program rewrite, two lines in the root starter), no contract, data or app change; the Docker image untouched; the cause confirmed (P-5) and the upstream bug identified (P-6). Escalation trigger: any change to the Docker image's `base.conf` handling, to supervisord's own config, or a need to reach existing installs in place (FU-792-01).

## Current path and cause

`autobyteus-wsl-start` → `supervisord` with `desktop-wsl.conf` → tigervnc (`start-vnc-wsl.sh`, Xvnc `:99`) and the X programs xfce, fcitx, disable_screensaver and copyq start together (supervisor ignores `depends_on`). An X program that starts before `/tmp/.X11-unix/X99` exists falls back to TCP `127.0.0.1:6099` (xrdb in `startxfce4`, P-5). Under mirrored networking that connect is never refused (P-6, WSL's bug), so it waits ~127 s and the desktop draws late.

## Changes

1. **New `autobyteus-server-ts/docker/wsl/wait-for-x-wsl.sh`**, installed by `Dockerfile.wsl` as `/usr/local/bin/wait-for-x-wsl.sh` (755). It waits until the X socket of its `DISPLAY` (`/tmp/.X11-unix/X${DISPLAY#:}`) exists as a socket, checking every 0.1 s for at most `WAIT_FOR_X_SECONDS` (default 30), then `exec "$@"` in either case (REQ-5: never worse than today). A comment says why (840-F3: an X program started before its server falls back to TCP loopback, which WSL's mirrored mode never refuses).
2. **`desktop-programs.mjs`:** `generate` also prefixes the command of the four X programs (`xfce`, `fcitx`, `disable_screensaver`, `copyq`; a fixed list beside `names`) with `/usr/local/bin/wait-for-x-wsl.sh `, keeping the rest of each command unchanged (supervisor splits the line, so `fcitx`'s `/bin/bash -lc '…'` passes through as arguments). `dbus` and `tigervnc` are not wrapped. `check` asserts each of the four commands starts with the wrapper, and tigervnc's stays `start-vnc-wsl.sh`, so the archive check (`check-archive.sh`) rejects an unwrapped one.
3. **`autobyteus-wsl-start` `--start`:** after `end_user_session` (no X server is alive) and the `install -d -m 1777 /tmp/.X11-unix`, remove `/tmp/.X11-unix/X99` and `/tmp/.X99-lock` (`rm -f`, fixed names, no glob), so the socket the wrapper waits for is the new server's (P-7). `start-vnc-wsl.sh`'s own stale-lock check stays.
4. **`Dockerfile.wsl`:** `COPY --chmod=755 wait-for-x-wsl.sh /usr/local/bin/wait-for-x-wsl.sh`; `check-archive.sh` also checks the file is present and executable.

Not changed: the Docker image and its `base.conf` (REQ-6), supervisord's config, the app, the WSL networking mode, Windows firewall settings (DEC-5).

**Reach.** The image is imported once at setup, so this reaches new installs (and a Remove-and-reinstall), not an existing beta install in place (FU-792-01 owns replacing the base). No stable release has the Windows Linux yet, so every stable user gets it. The founder's PC gets it at the checklist's step 7 (Remove, reinstall) or a fresh setup. The beta's release notes say so.

## Tests

- `docker/wsl/tests/desktop.test.mjs`: `generate` wraps exactly the four X programs and changes nothing else (the expected output updated); `check` rejects a missing wrapper on any of the four, a wrapped `dbus` or `tigervnc`, and still all the existing cases.
- A wrapper test (new, in the same folder): with the socket present it execs at once; with it created after 0.3 s it execs after it appears; with none it execs after `WAIT_FOR_X_SECONDS` (a short value); arguments with spaces and quotes pass through unchanged.
- `docker/wsl/tests/start.test.mjs`: `--start` removes a stale `X99` socket and lock before supervisord starts.
- WSL archive build and `check-archive.sh` pass (AC-6); the Docker image's supervisor files are unchanged (diff).
- On the founder's PC (API/E2E, AC-4), with the new archive imported (fresh setup or step 7): mirrored mode, three starts, time from the screen server's start to the desktop drawn (under 15 s each; today 134-136 s); one start in NAT mode if the run switches back anyway, else the existing NAT evidence from 792 stands.

## Change scope

Modifies: `autobyteus-server-ts/docker/wsl/{wait-for-x-wsl.sh (new), desktop-programs.mjs, autobyteus-wsl-start, Dockerfile.wsl, check-archive.sh}` and `docker/wsl/tests/`. Leaves alone: the Docker image, the app, supervisord's config, the WSL loopback bug (FU-840-02). Follow-ups: FU-840-02.

# Part 3 — the Linux's own files follow the app (the Linux layer update, from FU-792-01)

- Basis: requirements-doc.md part 3 (UC-3, REQ-7…10, AC-7…10; Approved, SR-003); investigation P-8; DEC-6, DEC-7. Builds on part 2 (its `wait-for-x-wsl.sh` and `desktop-programs.mjs` change become layer files). Authorities read: design-principles.md, DESIGN.md, 792's design-spec (DS-B2, DS-B4, DS-B5, CR-9).
- Classification: **task_size Medium, architectural_risk High.** Evidence: about eight files in two packages and the Windows build, inside the existing owners (`WslHost`, `WindowsServerManager`, the WSL build). High because it adds a deployment path: at every start the app runs a root installer that replaces system files in the user's Linux. A mistake there could stop every existing install from starting. Escalation trigger: a need to change system packages, the base or the in-image starter through this path (that is FU-792-01's base swap), or any data move.

## The layer

The files the WSL build writes on top of the base image, all from one folder **`autobyteus-server-ts/docker/wsl/layer/`** (moved from `docker/wsl/`):

| Source file | Installed as | Mode |
| --- | --- | --- |
| `wsl.conf` | `/etc/wsl.conf` | 644 |
| `supervisord-wsl.conf` | `/etc/supervisor/wsl/supervisord.conf` | 644 |
| `autobyteus-wsl-start` | `/usr/local/bin/autobyteus-wsl-start` | 755 |
| `wait-for-x-wsl.sh` (part 2) | `/usr/local/bin/wait-for-x-wsl.sh` | 755 |
| `desktop-programs.mjs` | not installed; makes `/etc/supervisor/wsl/desktop-wsl.conf` (644) from the base's `/etc/supervisor/conf.d/base.conf` | — |
| (none) | `/usr/local/bin/start-vnc-wsl.sh` (755), made from the base's `start-vnc.sh` with today's `sed` | — |
| `install-wsl-layer.sh` (new) | not installed; the installer | — |

System packages, the vncuser groups (the apt `RUN` in `Dockerfile.wsl`), the in-image starter and the built-in server package stay in the image (system level; not in the layer).

**The layer's contract with the image (AR-002).** The layer follows the app, while everything it relies on stays as the user's imported archive has it: `/usr/bin/node`, `bash`, `tar`, `mktemp`, `setpriv`, `supervisord`, `base.conf`, `start-vnc.sh` and the in-image starter with its flags. **Invariant:** layer files use only what every released archive has (today: v1.5.17-beta.2's; `git diff v1.5.17-beta.2 HEAD -- docker/wsl docker/starter` is empty apart from this Task). A change that needs more (a new package, a newer starter) goes through FU-792-01's base swap, not the layer. The same text heads `install-wsl-layer.sh` as a comment.

**The layer's bytes are the same on every OS (AR-001).** The archive is built on Linux (`build-wsl`, `ubuntu-latest`) and the app on Windows (`build-windows`, `windows-2022`, `core.autocrlf` on), and the id is a hash of the bytes. A new root **`.gitattributes`** line `autobyteus-server-ts/docker/wsl/layer/** text eol=lf` makes every checkout write these files with LF, so both builds pack the same bytes.

## `install-wsl-layer.sh <dir>` (new, runs as root in the Linux)

1. **Its id:** `sha256sum` over the fixed list of source files above, in that order, hashed again (`--id <dir>` prints only this). A missing listed file fails.
2. **Unchanged:** if `/etc/autobyteus/wsl-layer-id` holds the id, print `LAYER unchanged <id>` and exit 0, writing nothing (REQ-8).
3. **Stage and check first (REQ-9):** in a new root-only folder `/etc/autobyteus/.layer-staging`, make every file: copies, `desktop-wsl.conf` with `node desktop-programs.mjs generate` then `check`, `start-vnc-wsl.sh` with the `sed` and its `grep`, `bash -n` on each shell script. Any failure exits non-zero before anything is replaced.
4. **Replace:** first write every file with `install -o root -g root -m <mode>` to `<target>.new` in the target's own folder (absolute paths). Only when all are written, `mv -fT` each over its target, `/etc/wsl.conf` last. Note whether `/etc/wsl.conf` changed (`cmp`).
5. **Mark last:** write the id to `/etc/autobyteus/wsl-layer-id` the same way, remove the staging folder, print `LAYER installed <id>`, plus ` restart` when `wsl.conf` changed (WSL reads it only when the Linux boots).
6. A `LAYER_ROOT` variable (default empty) prefixes every absolute path, for tests only.

## The image build (REQ-10)

`Dockerfile.wsl`: keep the apt `RUN`; replace the three `COPY` lines and the generate `RUN` with `RUN --mount=type=bind,source=layer,target=/tmp/layer bash /tmp/layer/install-wsl-layer.sh /tmp/layer`. `check-archive.sh`: also check `/etc/autobyteus/wsl-layer-id` equals `install-wsl-layer.sh --id` of the checkout's `layer/` (the bind path `/archive-check/layer/`), and that `wait-for-x-wsl.sh` is executable; the existing checks stay.

## The app

1. **Build (`autobyteus-web/build/scripts/build.ts`, Windows only):** pack `resources/wsl-layer.tar` from `../autobyteus-server-ts/docker/wsl/layer/` with the `tar` package (regular files only, no owners); `win.extraResources: [{ from: 'resources/wsl-layer.tar', to: 'wsl-layer.tar' }]`. **Before packing, check the bytes (AR-001):** the build fails if any layer file contains `\r`; when `CI` is set (every release build), it also fails if any file differs from `git show HEAD:<path>`. A local build with uncommitted layer edits only warns. The id algorithm stays only in `install-wsl-layer.sh`.
2. **`WslHost` (`electron/windows/wslHost.ts`):** a new `rootWithInput(script: string, input: Buffer, timeout)` that spawns `wsl.exe -d <name> -u root --exec /bin/bash -c <script>` with the same reduced `environment()`, writes `input` to stdin, and resolves with stdout or rejects with exit code and stderr. It stays the one place Windows programs are started.
3. **New `electron/windows/wslLayer.ts`:** `syncWslLayer(host, bundlePath)` reads the bundle and runs this fixed script (no user data in it):
   `set -eu; umask 077; d=$(mktemp -d /run/autobyteus-layer.XXXXXX); trap 'rm -rf -- "$d"' EXIT; tar -x --no-same-owner -f - -C "$d"; bash "$d/install-wsl-layer.sh" "$d"`.
   It uses only `bash`, `mktemp` and `tar`, which every earlier archive has. It returns `{ state: 'unchanged' | 'installed', id, restart }` from the `LAYER` line; anything else is an error. Timeout 120 s; it takes the start's abort signal.
4. **`WindowsServerManager.prepareStart` (`electron/server/windowsServerManager.ts`):** after its existing stop of a running node, call `syncWslLayer` with `join(process.resourcesPath, 'wsl-layer.tar')`. Log the result. On `restart`, `host.terminate()` before the hold, so WSL reads the new `wsl.conf`. On an error, log it (with stderr) and start with the earlier files; the next start tries again (REQ-9). A development run (`app.isPackaged` false): log and skip. A packaged app without the bundle is an error, logged as above. No new screen or text.

**Order on an existing install after an app update:** app start → `prepareStart` (stop, layer sync) → hold `autobyteus-wsl-start --start` (now the new script) → health → DS-B4 updates the server to the app's version in place. On a new setup: import → first start → `LAYER unchanged` (REQ-10).

**Trust:** the app already runs anything as root in this Linux through `wsl.exe -u root`, and only the Windows user can change the app's files, so the installer crosses no new boundary. The tar comes from the app's own resources; GNU tar refuses `..` members and strips leading `/`.

## Tests

- `docker/wsl/tests/layer.test.mjs` (new), with `LAYER_ROOT` in a temp tree holding a fake `base.conf` and `start-vnc.sh`: a first run installs every file with its mode and writes the id; a second run prints `unchanged` and changes no file (content and mtime); a bundle with a broken `autobyteus-wsl-start` (`bash -n` fails) or a `base.conf` the check rejects exits non-zero and leaves every target and the id as they were; a changed `wsl.conf` prints `restart`; `--id` equals the written id.
- `desktop.test.mjs`, `start.test.mjs`: paths updated to `layer/`.
- `wslLayer.spec.ts` (new): parses both `LAYER` lines; rejects other output; passes the fixed script and the bundle bytes.
- `windowsServerManager.spec.ts`: the sync runs after the stop and before the hold; `restart` terminates before the hold; a failed sync is logged and the hold still runs; no bundle skips.
- The build: the Windows build's `wsl-layer.tar` lists exactly the layer files; a layer file with `\r` fails the build; under `CI`, a file that differs from `HEAD` fails it.
- The WSL archive build and `check-archive.sh` pass, with the id check (AC-10).
- **The released bytes (AC-10, AR-001):** on the next beta's (or a `build_only` run's) artifacts, `install-wsl-layer.sh --id` over the `wsl-layer.tar` extracted from the `build-windows` installer equals the `/etc/autobyteus/wsl-layer-id` of the `build-wsl` archive.
- On the founder's PC (API/E2E), with the `build-windows` artifact (the next beta or a `build_only` run), never a local Mac build: the existing setup (beta.2's archive, updated to beta.3) updated to the next beta: the first start logs `LAYER installed`, the files match, part 2's AC-4 passes without a reinstall, the data, sign-ins and shared folders are unchanged (AC-7); the next start logs `unchanged` (AC-8).

## Change scope

Modifies: the root `.gitattributes` (new, one line), `autobyteus-server-ts/docker/wsl/` (the files move into `layer/`; new `install-wsl-layer.sh`; `Dockerfile.wsl`; `check-archive.sh`; tests), `autobyteus-web/build/scripts/build.ts`, `autobyteus-web/electron/windows/{wslHost.ts, wslLayer.ts (new)}`, `autobyteus-web/electron/server/windowsServerManager.ts`, and their tests. Leaves alone: the Docker image, the setup's import, the server's in-place update, system packages and the base (FU-792-01's base swap, after stable per DEC-8). Part 2's design stands; its `Dockerfile.wsl` and `check-archive.sh` items are absorbed here.

# Part 4 — the Windows update installs without the setup window (840-F4)

- Basis: requirements-doc.md part 4 (UC-4, REQ-11, REQ-12, AC-11, AC-12; Approved on the founder's word, DEC-9); investigation P-9.
- Classification: **task_size Small, architectural_risk Low.** One argument in the updater's one install call, no contract or data change. Escalation trigger: a need to change the installer type, per-machine handling or signing.

## Change

`autobyteus-web/electron/updater/appUpdater.ts` l.331: `quitAndInstall: () => autoUpdater.quitAndInstall(true, true)`, with a comment: silent, so Windows' assisted installer skips its pages (840-F4); `--force-run` reopens the app; a per-machine install still gets Windows' permission prompt; macOS and AppImage ignore the flag. Every install path (automatic and "Restart to update") goes through this one call (`appUpdateInstallAttempt.ts`), so nothing else changes.

**The installer side (SR-007, IR-004 Design Impact).** The install arguments come from the app that is already installed, so beta.3 (and beta.2) start the next installer with `--updated --force-run` and no `/S`: the change above alone would take effect only from the update after next. So the new installer also makes itself silent when it is an update: in `autobyteus-web/build/windows/uninstall.nsh` (the NSIS include the build already ships), a `customInit` macro: `${If} ${isUpdated}` → `SetSilent silent`, with a comment (840-F4; `--updated` is passed only by electron-updater). This uses electron-builder's own hooks and paths (app-builder-lib 25.1.8, read): `customInit` runs in `.onInit` after `initMultiUser`; the install section's existing branch elevates a silent update of a per-machine install itself (`UAC_RunElevated`, Windows' permission prompt; a declined prompt quits without changes); `installSection.nsh` starts the app when `isForceRun` and silent, and beta.3 already passes `--force-run`. First installs and interactive removal are unchanged (`isUpdated` false). The app-side `quitAndInstall(true, true)` stays, so the arguments are right from the next version on. If the user declines the permission prompt, the installer ends without changes and the next opening offers the update again (electron-updater's existing behavior).

## Tests

- `appUpdater.spec.ts`: the install step calls `quitAndInstall(true, true)`.
- The include: `customInit` is defined, guarded by `isUpdated`, and the build's NSIS config still includes the file (a build-config test or a check on the generated script).
- On the founder's PC (API/E2E, AC-11): beta.3 → the next beta with automatic update: no setup page; Windows' permission prompt only (his install is for all users); AutoByteus reopens on the new version; the in-place server update follows; this is also part 3's AC-7 run.

## Change scope

Modifies `appUpdater.ts` and its spec, and `build/windows/uninstall.nsh` (the `customInit` macro, SR-007). Leaves alone: the installer type and options in `build.ts`, first install, per-machine handling (electron-builder's own), signing, macOS and Linux updates. Classification stays Small / Low: one guarded macro on an existing hook whose silent per-machine path the template already has; the PC run (AC-11) is its proof.
