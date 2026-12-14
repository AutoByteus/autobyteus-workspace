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
