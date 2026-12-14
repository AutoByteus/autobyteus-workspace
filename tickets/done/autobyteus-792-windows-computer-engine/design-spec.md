# Design Spec — autobyteus-792

Part A (the engine's setup record fix, ex-autobyteus-819; delivered) and Part A2 (delivered) first; Part B (Windows) from B.1 on. Revisions: Part A SR-001/SR-002, Part A2 SR-003, Part B SR-009 (design round 1), SR-010 (DEC-015) and **SR-011 (design round 2, current)**.

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (SR-002 the genuine 770 record; SR-003 Part A2, the boot's network wait).
- Approved requirements baseline: Part A of `requirements-doc.md` (REQ-A1, REQ-A2, AC-A1…AC-A4). Approved 2026-12-13 by the Solution Designer within the founder's direction: "the urgent fix also in windows ticket". The founder is informed.
- User approval of the design: not required for Part A. It is a defect fix inside the package, with no contract or visible-flow change beyond the failure text.
- Design status: `Ready`.
- Investigation: `investigation-notes.md` § Part A.
- Authorities read (2026-12-12/13, this conversation): `.claude/skills/solution-designer/references/design-principles.md`; the project's `DESIGN.md` (rule 7 bad data contained, rule 9 second exception); 808's `design-spec.md` C-D and DS-015 (archived at `tickets/done/autobyteus-808-share-any-folder/`).

## Current-State Read

Package `autobyteus-extensions/computer-engine/server/index.mjs` at `origin/main` `43c5911aff`:
- `readStamp` (l. 229-240): `try { JSON.parse(readFile) … valid ? stamp : null } catch { return null }`. Every failure reads as "no stamp".
- `install` (l. 499-515): `if (!stamp) await clearUnfinished(ctx)` → `deleteVm` (`limactl stop --force`, `limactl delete --force`, `rm instance`) and the removal of `lima/`, `cli/`, `home/`, `docker/`, `create.yaml`. Then `list = stamp ? PROGRAMS.map(pins) : Object.values(pins)`, so all three programs are downloaded when a stamp exists.
- `setUpStamp` → `readStamp`; used by `start` (l. 565: throws `TEXT.notSetUp`) and `status` (l. 622: `{ready:false, message: TEXT.notSetUp}`).
- `download` skips a file already present with the right SHA-256.

## Task Size And Architectural Risk

- `task_size`: Small (one function's error handling, one list, their tests; one file).
- `architectural_risk`: Low. Same owner (the package's set-up section). No contract change: C-2 and C-D's shape are unchanged, and the stamp's meaning narrows from "absent or unreadable" to "absent". No core, web or persisted-data migration.
- Escalation trigger: if the fix needs a change outside `index.mjs` and its tests, or a new field in the stamp, stop and return it as Design Impact.
- Route: direct implementation (handoff rule: Small, Low).

## Intended Change

1. **`readStamp` classifies** (REQ-A1). It returns:
   - `null` when the file does not exist (`ENOENT`);
   - `null` for the **genuine** unreleased 770 record only (corrected SR-002): parsed JSON whose own keys are exactly `pins`, where `pins` has exactly the four keys `lima`, `image`, `engine`, `cli`, each a 64-character lowercase hex SHA-256. That is what 770 wrote (`ac4ed3d` l. 232 `ownPins` over all four pins, l. 431 `{ pins: ownPins }`). 808's writer never puts `image` inside `pins`, so this shape can only come from 770 (808 C-D "Discard or Rebuild"). SR-001 said "a `pins` object and no `image` key", which also matched `{"pins":{}}`, three pins with no image and `"replacing"` records, and so deleted a kept machine (the Linux Solution Designer's static review of `d46741823d`, 2026-12-13);
   - the stamp when it has the current shape (as today; `"replacing"` values are valid strings).

   Anything else throws `new Error(TEXT.stampUnreadable(reason))`: another read error (`EACCES`, `EIO`, `EISDIR`…), unparseable JSON, or any other shape. `reason` is the error code, or "it is not valid JSON", or "its content is not a setup record".
2. **The text**: `stampUnreadable: (reason) => \`Its setup record cannot be read: ${reason}. Nothing was deleted.\``.
3. **`status`** catches only this error from `setUpStamp` and returns `{ ready: false, message }` with its text. **`start`** lets it throw. **`install`** lets it throw before `clearUnfinished` or any download.
4. **Downloads** (REQ-A2): `const list = stamp ? changedPrograms(stamp).map((name) => pins[name]) : Object.values(pins)`. With nothing changed, the list is empty. The cleanup of `downloads/` at the end keeps today's keep-set.
5. The file header's stamp line says "its absence (not an unreadable one) means not set up".

## Part A2 (SR-003): the network wait at boot

- Change: in `vmYaml`, after `ssh:` and before `hostResolver:`, add
  ```yaml
  param:
    internal_netplanOptional: "true"
  ```
  This is Lima 2.3.1's own `_images/ubuntu-26.04.yaml` setting, consumed by `pkg/cidata/cidata.TEMPLATE.d/network-config` (l. 9-10: `optional: true`). Lima's `validate.go` l. 719 accepts the key.
- Why both platforms: the setting belongs to the image (Ubuntu 26.04, LP #2136392), not to vz or QEMU, and upstream sets it for every architecture.
- Owner and order: my team changes main's `vmYaml` (the Mac description) and lands it first. The Linux team rebases onto that hash and sets the same param in its own x64 description on its branch; it does not edit main's `vmYaml`.
- `mountsOf`'s regex reads `mounts:` up to the next top-level key, which stays `containerd:`, so it is unaffected.
- Size: +2 lines.
- Classification: Small / Low; direct route. A real-VM proof is required (AC-A5) because the cause cannot be shown in a scripted test.

## Change Scope

- Modify: `autobyteus-extensions/computer-engine/server/index.mjs` (the set-up section, `status`), `autobyteus-extensions/tests/computer-engine.test.mjs`.
- Left alone: core (`ExtensionManager` already shows a failed Install or Update with the package's message and keeps `updateFailure`), the web, the extension contract, the catalog, the Linux build (it takes the fixed package), and Part B.
- Size: about +12 effective lines, to ~502 of the 600 bound (808 SR-019/SR-025). The guardrail is not made worse beyond the bound.
- Follow-ups: none.

## Design Walk

| Case | Result |
| --- | --- |
| Engine installed, `engine.json` unreadable (permission or I/O), user presses Update | `install` throws "Its setup record cannot be read: EACCES. Nothing was deleted."; Update fails with the steps (808 C-J); VM, image and kept computers stay |
| Same, the app starts | `status` not ready with the text; a computer start is refused with it; nothing deleted |
| `engine.json` torn or edited by hand (not JSON) | as above, reason "it is not valid JSON" |
| No `engine.json` (first install, or a set-up cut short) | `null` → `clearUnfinished` and `setUp`, as today (AC-A2) |
| Genuine 770 record (`{pins:{lima,image,engine,cli}}`, four hex hashes) | `null` → set up again, as today (808 C-D) |
| `{"pins":{}}`, three pins with no `image`, three pins with `"replacing"` and no `image`, four pins with a non-hex value, or extra top-level keys (SR-002) | refuse with "its content is not a setup record"; nothing deleted |
| Update with only the engine changed, Lima and CLI archives deleted from `downloads/` | only the engine archive downloaded (AC-A3) |
| Update after a failed one (`"replacing"` values) | those programs differ from the pins → downloaded and replaced (808 SR-025 unchanged) |
| Nothing changed (same pins) | nothing downloaded; "the virtual machine is kept" |

## Guidance For Implementation

- Workspace: `autobyteus-extensions`, a new worktree and branch `codex/autobyteus-792-stamp-read` from `origin/main` `43c5911aff`. Finalization: its own merge into the extensions `main` (the PM sends the hash to the Linux team). The ticket's documents stay on the superrepo branch `codex/autobyteus-792-windows-computer-engine`.
- SR-002 tests: `{"pins":{}}`, three pins with no image, and three pins with `"replacing"` and no image each refuse (no `limactl stop/delete`, the folders remain). The genuine 770 record (four hex pins including `image`) is still cleared and set up again.
- Tests with the existing scripted `limactl`/`docker` harness. Unreadable cases: a directory at `engine.json` (`EISDIR`) and `chmod 000`, skipped when running as root. Assert no `stop`/`delete` call in the scripted `limactl` log and that the folders remain.
- TESTING.md applies: test data in temporary folders only; no real VM is needed for Part A.

---

# Part B: AutoByteus for Windows users (SR-011: design round 2, after ARCH-REV-001)

## B.1 Solution And Approval Basis

- Current solution revision ID: `SR-011`. The Part B rounds:
  - SR-004…SR-008: requirements;
  - SR-009: design round 1, which ARCH-REV-001 failed;
  - SR-010: DEC-015, no server in the Windows app;
  - SR-011: this round, answering AR-001…AR-012, plus DEC-016 (a beta release in this ticket), DEC-017 (the window's same-computer features on Windows) and DEC-018 (the founder: Your AutoByteus has its own desktop, as a Docker node).
  - SR-012: ARCH-REV-002's AR-013 (phones and other computers) answered by DEC-019 (the founder: configuration first, WSL's mirrored networking), and AR-014.
  - SR-013: ARCH-REV-003's AR-015…AR-017: the running mode from `wslinfo` (P-31), the panels' rules, the restart order, and Docker nodes on the same PC (DEC-020).
- Requirements: Part B of `requirements-doc.md` at SR-011.
  - The founder approved UC-B1…UC-B9, REQ-B1…REQ-B11 and AC-B1…AC-B12 at SR-005, SR-008 and SR-010.
  - SR-011 adds UC-B10 (the window's features that touch this computer) and REQ-B12. I decided them within the approved direction and the founder's UI delegation (DEC-009). DEC-017 records why.
- UI:
  - the Product design `windows-first-run-792`, integrated at design `personal` `fe1f899f` and approved under DEC-009;
  - B.12 gives the texts SR-011 adds, which go to Product as a result correction.
- Design approval: an architecture review Pass counts as the founder's design approval (global rule `founder-rule-architecture-pass-is-design-approval.md`). Nothing is built before it.
- Evidence in `investigation-notes.md`:
  - "The founder's Windows PC";
  - "The real WSL test" (W-01…W-17);
  - "Design investigation, round 1" (P-12…P-16), "round 2" (P-17…P-24) and "round 3" (P-25…P-27, with the code read for ARCH-REV-001).
- Authorities read (2026-12-13, this conversation):
  - `.claude/skills/solution-designer/references/design-principles.md` (whole);
  - the project's `DESIGN.md` (rule 9 and its exceptions, rule 12, rule 13);
  - `autobyteus-server-ts/docs/modules/extensions.md` (contract parts 4, the role, the Computer Engine);
  - `computers.md` (Shared folders, Kept computers, The Computer Engine);
  - `docs/design/node_access_model.md` NA-3, NA-5;
  - the desktop's `electron/server/*`, `electron/browser/*` and `electron/application/electronApplication.ts`;
  - `types/node.ts`;
  - the image's `docker/Dockerfile.monorepo`, `entrypoint.sh`, `supervisor-autobyteus-server.conf` and `starter/*`;
  - Microsoft's WSL pages (settings, networking, `--exec`);
  - GitHub's "About releases" (the 2 GiB asset limit);
  - `RELEASE.md`.
- Review basis: ARCH-REV-001 (`design-review-report.md`, Fail, AR-001…AR-012). Every finding is answered in B.15.

## B.2 Current-State Read

- **The desktop on Windows** starts its own node natively.
  - `ServerManagerFactory` (`electron/server/serverManagerFactory.ts` l.15-30) calls `WindowsServerManager.launchServerProcess` (`windowsServerManager.ts` l.27-60).
  - That runs `process.execPath dist/app.js --port --data-dir ~/.autobyteus/server-data` from `resources/server`, with `ELECTRON_RUN_AS_NODE=1` and `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1` (`serverRuntimeEnv.ts` l.102-116).
  - Before that, the base start (`baseServerManager.ts` `startAttempt` l.135-170) resolves `getServerRoot`, runs the first-run data setup (`AppDataService`) and validates the bundle, on every platform.
  - The graceful stop uses Node's IPC channel (`requestGracefulStop`, `ManagedBackendShutdownClient`, `stdio 'ipc'`).
  - The window is bound to the entry `embedded-local` (`types/node.ts`). The node trusts the desktop through a launch credential handed over at each start (NA-5).
- **The window's features that assume the node is on this computer** (round 3): local reads of absolute paths, native path drops, native folder pickers, image previews by local path and Reset server data. They all key on `isEmbeddedWindow`. The agents' browser tools reach the desktop's bridge on `127.0.0.1`.
- **The node image** (`Dockerfile.monorepo` l.74-155):
  - the `chrome-vnc` base;
  - the starter at `/opt/autobyteus/starter`, the built-in server package at `/opt/autobyteus/server-package`, and `system-level`;
  - supervisord runs the starter as root, after `entrypoint.sh` has written `<data>/.env`;
  - the starter installs newer signed server packages in place (C1–C4), if `/home/autobyteus/server-packages` is its own mount, and serves C2 on `/run/autobyteus/starter.sock`;
  - SIGTERM stops the server and ends the starter with 0.
- **Computers** need a node that is not in a container (`extension-availability.ts`). Core decides "in a container" from `/.dockerenv` alone. A Linux node gets computers from the Linux build of the Computer Engine (autobyteus-800, QEMU/KVM, not delivered yet).
- **Shared folders** (808):
  - `SharedFolders` owns the list in `<data>/computer-lists/shared-folders.json`.
  - A Linux folder may be "Read, write" in the home folder or under `/media/*` and `/mnt/*` (`canBeWritable`).
  - AutoByteus-Shared is `~/AutoByteus-Shared`.
- **Shown on the PC:**
  - P-18…P-22: the image, exported, imports as a WSL Linux on D:. Its starter runs the node as an ordinary user, Windows reaches it on `localhost`, and that user cannot mount a drive, start a Windows program or use sudo.
  - P-23: WSL stops the Linux about 15 s after its last `wsl.exe` session.
  - P-15/P-16: KVM works inside it.
  - P-25: the export carries `/.dockerenv`.
  - P-26: a root step makes the starter's update path and socket work, and `wsl -u root` mounts are seen by the user's sessions.
  - P-27: SIGTERM through `wsl.exe` stops the node gracefully.
  - P-31: inside the Linux, `wslinfo --networking-mode` answers the mode WSL runs in (`nat` on the PC; WSL 2.6.3).
  - P-30: with WSL's mirrored networking (`.wslconfig`) and a Hyper-V firewall rule for the port, the Linux sees the PC's Wi-Fi address and a device on the Wi-Fi reaches the node. Without them, only Windows `localhost` reaches it.
  - P-28: the image's own desktop (supervisord, TigerVNC on :99, Xfce) runs in this Linux with the server as the ordinary user `vncuser`, sudo removed. The runtime sign-in browser opens there, and supervisord stops cleanly on SIGTERM.
- **The Docker node's desktop** (base image `/etc/supervisor/conf.d/base.conf`): dbus, TigerVNC (`start-vnc.sh`, display `:99`, RFB on `127.0.0.1:5900`) and Xfce, all as `vncuser` (uid 1000). In the base image, `vncuser` has passwordless sudo (`/etc/sudoers.d/vncuser`, group `sudo`). Runtime sign-ins open a page through `BROWSER=/usr/local/bin/open-vnc-browser-url.sh`, which runs `xdg-open` (Chromium) on `:99` as `vncuser` (`sign-in-browser-availability.ts`: without `BROWSER` or a display, a sign-in only waits). Core shows a node desktop when the starter runs the server (`node-desktop-availability.ts`), and the window's Computers panel shows it when the node says so (`useNodeDesktopAvailability`, `ComputersPanel.vue` l.36).

## B.3 Task Size And Architectural Risk

- `task_size`: **Large**. It spans:
  - the desktop's Windows start and stop path;
  - a first-start sequence;
  - the Windows-side shared-folder authority;
  - the window's same-computer features;
  - the image's desktop running in that Linux;
  - the web's Computer Engine row and first-start screens;
  - the release pipeline (a new published archive in parts);
  - the installer;
  - the devkit.
- `architectural_risk`: **High**:
  - a new security boundary (REQ-B3);
  - a new published release artifact;
  - the desktop's node lifecycle on Windows;
  - a dependence on autobyteus-800's Linux engine for computers.
- Route: architecture review (handoff rules: Large/High).
- Escalation trigger: a need to change the extension contract, core's computer path, the node-update contracts C1–C4 or the browser bridge's API. (Core's node-desktop target gets one additive branch, DS-B11, and its Shared folders one gated field, DS-B3a, AR-022; Docker nodes are unchanged.) Shape B is chosen so that none of them changes; if one must, stop and return it as Design Impact.

## B.4 Intended Change (summary)

On Windows 11 x64, the desktop app no longer starts AutoByteus natively, and it carries no server (DEC-015).
- It keeps AutoByteus's own WSL Linux, imported on the drive the user chose from the release's WSL archive (the node image exported, without `/.dockerenv`, plus a WSL layer).
- It runs that Linux **as a Docker node runs (DEC-018)**: one `wsl.exe` process it holds runs a root start script. That script prepares the Linux, mounts only the folders in the desktop's own record, starts supervisord with the image's own desktop (TigerVNC, Xfce, Chromium on demand), and then becomes the starter. Both run as the ordinary user `vncuser`, whose sudo the WSL layer removes. Runtime sign-ins open in that desktop's browser. The Computers area shows Your AutoByteus's screen, as for a Docker node.
- The window stays bound to `embedded-local`, whose address becomes `http://localhost:<port>`.
- The desktop tells the window that this node does not share this computer's files. The window's file features then work as for a node elsewhere: the `node-file` route, uploads, and folder pickers mapped to shared folders.
- Agents browse in computers, as on a Docker node. The desktop gives the node no browser bridge.
- At the first start, the window installs the Computer Engine (`linux-x64`) in that node. Its computers are QEMU virtual machines under KVM inside WSL.

Nothing changes on the Mac or Linux, in the extension contract, in the node-update contracts or in the browser bridge's API. Core's computer path changes only additively and only behind `AUTOBYTEUS_SHARED_ROOT_FROM_HOST` (DS-B3a: `sharedRoot.missing`, no folder made on a WSL node; AR-022).

## B.5 Change Scope

- **Add (desktop, `autobyteus-web/electron/windows/`, a folder that imports nothing from `electron/server/`):**
  - `wslHost.ts`: calls `wsl.exe` with argument arrays (`--exec`);
  - `windowsSetup.ts`: the first-start step machine;
  - `wslArchive.ts`: the description, the parts and the checks;
  - `windowsSharedFolders.ts`: C-W2, the refusals, and the "prepare the Linux" call;
  - `windowsPaths.ts`: C-W3;
  - `windowsIpc.ts`: the IPC handlers of B.6 C-W5;
  - tests with a scripted `wsl.exe`.
- **Add (the archive's WSL layer, `autobyteus-server-ts/docker/wsl/`):**
  - `Dockerfile.wsl`: `FROM` the release image; `vncuser`'s sudo removed and `vncuser` added to `kvm`; the QEMU packages; `wsl.conf`;
  - `supervisord-wsl.conf` and `desktop-wsl.conf` (the image's `base.conf` desktop programs, TigerVNC on the socket; no starter);
  - `autobyteus-wsl-start` (the root start script: the credential from stdin, prepare, detach and mount, the desktop's supervisord, then the starter as `vncuser`; `--stop`; `--share` / `--unshare` for DS-B3);
  - `check-archive.sh`;
  - the release step `scripts/release/build-wsl-archive.sh` (export, `.dockerenv` removed, gzip, split, the description).
- **Modify (desktop):**
  - `electron/server/windowsServerManager.ts`: start, stop and restart through `WslHost`; the browser bridge's overrides not passed (as for a Docker node); no `getServerRoot`, no IPC stop, no `taskkill`;
  - `electron/server/baseServerManager.ts`: `startAttempt` calls a `prepareStart()` step that each manager defines. The native step (bundle root, first-run data, validation) moves to `NativeServerManager`, a new base of the Mac and Linux managers (`electron/server/nativeServerManager.ts`);
  - `electron/server/macOSServerManager.ts` and `linuxServerManager.ts`: extend `NativeServerManager` (no behavior change);
  - `electron/application/electronApplication.ts`: the Windows start order (B.8 DS-B1/DS-B2), the window context's new field, `reset-server-data` and `show-folder-dialog` on Windows, and the Windows IPC registration;
  - `electron/preload.ts` and its typings (`types/electron.d.ts`, `electron/types.d.ts`): the Windows channels of C-W5;
  - the window context type and `stores/windowNodeContextStore.ts`: `nodeSharesThisComputer` and `sharesThisComputersFiles`;
  - the consumers listed in B.9 "The window's same-computer features";
  - `components/settings/ComputersManager.vue`: the Your AutoByteus row, Windows only;
  - `stores/sharedFoldersStore.ts` (`startPick` l.112, `open` l.126, access and remove): on Windows each action goes through `windowsSharedFoldersStore` (DS-B3), so 808's Add folder never calls `show-folder-dialog` and never meets its `NOT_SHARED` answer; Open uses `windowsPathOf`. `components/settings/sharedFolders/*` show its states (AR-014);
  - a new `stores/windowsSharedFoldersStore.ts`;
  - the first-start and later-opening screens (new `components/windowsSetup/*`, from the integrated design), and `components/server/ServerLoading.vue` (no Reset on Windows; "Updating AutoByteus to {v}…");
  - `stores/extensionsStore.ts` (unchanged API) and a new `composables/useFirstStartEngineInstall.ts`.
- **Modify (build and release):**
  - `autobyteus-web/package.json`: `build:electron:windows` drops `pnpm prepare-server`, and `prepare-server:windows` is removed;
  - `scripts/prepare-server-dispatch.mjs`: on a win32 build host it says "The Windows app carries no AutoByteus server (autobyteus-792); nothing to prepare." and exits 0;
  - remove `scripts/prepare-server.mjs`, `scripts/lib/npm-before.mjs` and `scripts/__tests__/npm-before.spec.ts`;
  - `build/scripts/build.ts`: `extraResources` `resources/server` (l.247-249, 456) for mac and linux only;
  - `.github/workflows/release-desktop.yml`: a new job builds the WSL archive (B.6 C-W1) and uploads its parts and description as release assets. The Windows job (l.611-648) needs no change of its own; `release-desktop.yml` is signing code, so the same change appends its reviewed version to `reviewedSigningCode` in `scripts/desktop-package/check-release-trust.mjs` (the rule in that file; DEL-B-CI found it missing). The code review confirms, as 721's entry did, that the WSL job has no signing environment or secrets and that the triggers, permissions, the signer job, its environment and steps are unchanged;
  - the installer (electron-builder NSIS settings): the uninstall question (UC-B7);
  - `RELEASE.md`: the WSL archive assets and their check.
- **Modify (the image's starter, additive; IR4-F1, IR4-F3):** `autobyteus-server-ts/docker/starter/starter.mjs` (the `--launch-credential-from-env` flag: take the credential out of `process.env` at entry and hold it) and `server-supervisor.mjs` `start()` (the server's spawn environment gets `AUTOBYTEUS_RELEASE_VERSION=<serverPackage.version>` always, and the held credential when there is one), with their tests in `docker/starter/tests`; and `server-process.mjs` / `server-supervisor.mjs` / `starter-paths.mjs` (the free-port check is a bind probe of the server's host and port, with the WSL bound; CR-15, replacing CR-14's connect timeout) with their tests. C1–C4 and the starter's other behavior are unchanged; Docker nodes pass no flag.
- **Modify (core, additive; DEC-018, DEC-019):** `autobyteus-server-ts/src/node-desktop/node-desktop-availability.ts` (the socket branch), `src/desktop-streams/desktop-stream.ts` (`DesktopTarget` with `path`) and `src/remote-access/services/node-network-service.ts` and its `NodeNetwork` type (the `wslNetworking` field; the `nat` branch reports no addresses), with their tests. Docker nodes and computers keep their TCP targets; other nodes keep their network facts.
- **Modify (core, additive and gated; DS-B3a, CR-13, AR-022):** `autobyteus-server-ts/src/computers/shared-folders.ts` (`sharedRootFromHost`: no `ensureSharedRoot`, `sharedRoot.missing` from `lstat` and `/proc/self/mountinfo`, a missing root not offered to computers) and its view type, and the composition that builds `SharedFolders` (reads `AUTOBYTEUS_SHARED_ROOT_FROM_HOST` once), with their tests. Without the flag (Mac, Linux, Docker nodes) nothing changes, and `missing` is `false`.
- **Modify (web, DS-B3a):** `utils/computersClient.ts` (the `sharedRoot` type gains `missing`), `components/windowsSetup/WindowsSetup.vue` and `localization/messages/{en,zh-CN}/windowsSetup.ts` (`restartingWslNote`, `takingLonger`; CR-18), `stores/sharedFoldersStore.ts` (carries the root's `missing`), `components/settings/sharedFolders/SharedFoldersPanel.vue` (no fixed `missing: false` for the root), `components/settings/sharedFolders/SharedFolderRow.vue` (the root's not-shared lines), `components/settings/sharedFolders/ComputerDialogs.vue` (a missing root is not offered, IR-010) and `localization/messages/{en,zh-CN}/sharedFolders.ts` (`rootNotShared`, `rootNotSharedHelp`), with their tests.
- **Modify (the WSL layer, CR-12, CR-13):** `autobyteus-server-ts/docker/wsl/autobyteus-wsl-start` (the uid stop in `--stop` and `--start`; AutoByteus-Shared's name made right; the flag exported), with its tests; `autobyteus-web/electron/server/windowsServerManager.ts` logs the names `--stop` reports as ended (IR-010), stops a launched hold whose stop was not requested (CR-16), overrides `waitForPortToBeFree` with the Windows listener check (CR-17, a new small `electron/windows/windowsPortHolder.ts` for the `netstat`/`tasklist` read), and closes the desktop's own connections to the node before and after the stop (CR-15): the two sessions, and one owned keep-alive agent used by C1's client and the `axios` health checks in `serverStatusManager.ts`, the preflight and `HealthChecker` (IR-011), and the private-network proxy's polling of the embedded node (`electron/privateNetwork/privateNetworkProxy.ts` `readEmbeddedPrivateNetwork`, given that agent's fetch through `electron/application/electronApplication.ts` → `electron/privateNetwork/desktopPrivateNetwork.ts` on Windows only; global fetch, PAC handling, credentials and every other request unchanged; IR-011 final), with tests.
- **Modify (web, DEC-019, DEC-020, IR4-F4):** `types/remoteAccess.ts` (`NodeNetwork.wslNetworking`); `utils/phoneAccess/phoneConnectionWays.ts` (readiness and `wifiAllowOffer` for `mirrored`); `stores/phoneAccessStore.ts` (also `thisComputerAddresses` from `this-computer:addresses` on Windows) and `components/settings/phone/PhonesPanel.vue` (the setup card, a new `components/settings/phone/WslNetworkSetupCard.vue`); `stores/privateNetworkNodesStore.ts`, `components/settings/nodes/LocalNetworkVisibility.vue` and `LocalAllowPrompt.vue` (the NAT line, no Allow).
- **Modify (devkit):** `autobyteus-application-devkit/src/engine/autobyteus-installation.ts` and its tests (B.11 rule), released as the devkit's next breaking version. Its npm publication is a separate decision.
- **Modify (project rule):** `DESIGN.md` rule 9's third exception gets one sentence (DEC-015, the founder's yes).
- **Left alone:**
  - core's `computers/*` except DS-B3a's gated change to `shared-folders.ts`; `extensions/*`, `agent-tools/browser/*` and the sign-in browser rule;
  - the browser bridge's server and API;
  - the image's own desktop files for Docker nodes (`base.conf`, `start-vnc.sh`, `open-vnc-browser-url.sh`); the WSL layer adds its own variants;
  - the starter's contracts C1–C4, and its code except the additive points and the CR-15 port check above;
  - core's launch-credential intake (`launch-credential-intake.ts`) and the node-access model's rules (NA-5, NA-15 hold as written; the residual is FU-792-07);
  - the Computer Engine package (the Linux team owns `linux-x64`, autobyteus-800);
  - `computer-folders.ts` (the Linux team's DEC-008 untouched);
  - the Mac and Linux start paths (only moved into `NativeServerManager`, the same code).
- **Follow-ups:**
  - FU-792-01: replacing AutoByteus's Linux base while keeping its data;
  - FU-792-02: an import of native-Windows 1.5.8 data, if users ask;
  - FU-792-03: Lima's 9p over drvfs performance, with 800;
  - FU-792-04: a "Share this folder" action from the folder picker's refusal;
  - FU-792-05: a reset of Your AutoByteus's data on Windows, if users ask (DEC-017);
  - FU-792-06: the Docker node's sign-in line, "Open its screen";
  - FU-792-07: NA-15 covers inheritance only; programs of the node's own user can read `/proc/<pid>/environ` and the local control socket, on every platform's embedded node.

## B.6 Data Contracts (DESIGN rule 13)

No core record, extension contract, node-update contract or browser-bridge API changes. Five Windows-side contracts are new.

### C-W1: the WSL archive and its description (release assets)

The description is the asset `autobyteus-wsl-<version>-x64.json`:

```json
{
  "version": "1.5.17",
  "format": "tar.gz",
  "sha256": "<64 hex, of the joined archive>",
  "bytes": 2481000000,
  "unpackedBytes": 5904000000,
  "parts": [
    { "file": "autobyteus-wsl-1.5.17-x64.tar.gz.001", "sha256": "<64 hex>", "bytes": 1900000000 },
    { "file": "autobyteus-wsl-1.5.17-x64.tar.gz.002", "sha256": "<64 hex>", "bytes": 581000000 }
  ]
}
```

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `version` | the node version inside; equals the app's | release step | `WslArchive`: refuses a mismatch (one release, rule 9) |
| `format` | always `tar.gz` (`wsl --import` takes a gzip'd tar, W-01) | release step | `WslArchive`: refuses another value |
| `sha256`, `bytes` | the joined archive | release step | `WslArchive` checks it after joining, before import; the progress total |
| `unpackedBytes` | the imported disk's size, measured at build | release step | the space rule (REQ-B5: `unpackedBytes` + 10 % + `bytes` on the drive) |
| `parts[]` | the parts in order. Each is at most 1,900,000,000 bytes, under GitHub's 2 GiB limit per asset | release step | `WslArchive` downloads each, checks its `sha256`, and resumes from the first part that is missing or wrong |

- **URLs:** `https://github.com/AutoByteus/autobyteus-workspace/releases/download/v<app version>/<name>`, for the description and each part. The app's version selects the release, so there is no "latest" lookup. The trust is GitHub's HTTPS release assets, as for electron-updater's `latest.yml`.
- **The archive** (built by `build-wsl-archive.sh` in the release workflow):
  1. `docker build -f docker/wsl/Dockerfile.wsl` from the release image. This layer:
     - makes `vncuser` (uid 1000) an ordinary user: it deletes `/etc/sudoers.d/vncuser` and removes `vncuser` from group `sudo`. It adds it to group `kvm`, and gives it `/home/autobyteus` and its contents;
     - installs `qemu-system-x86` and its firmware (800's prerequisites, so the user is never asked);
     - writes `/etc/wsl.conf`: `[automount] enabled=false, mountFsTab=false`, `[interop] enabled=false, appendWindowsPath=false`, `[user] default=vncuser`, `[boot] systemd=false`;
     - installs `/etc/supervisor/wsl/supervisord.conf`. It includes `desktop-wsl.conf` and `server-wsl.conf`. supervisord runs the desktop only (IR4-F1); the starter is not one of its programs. `desktop-wsl.conf` is made at build from the image's own `conf.d/base.conf` by an **allowlist of programs** (CR-9; P-34 read the real `base.conf`): `dbus`, `tigervnc` (its command replaced by `start-vnc-wsl.sh`), `xfce`, `fcitx`, `disable_screensaver` and `copyq`, each copied unchanged except TigerVNC's command. **Left out:** `chrome` (`start-chrome.sh`, which runs Chromium with `--remote-debugging-port=9222`), `socat` (TCP 9223 → 9222) and `websockify` (`0.0.0.0:6080`). In WSL every Linux listener is forwarded to Windows `localhost`, so a DevTools port or a web VNC port would be open to every program on the PC, with no credential. The sign-in browser still opens: `open-vnc-browser-url.sh` uses `xdg-open`, which starts `/usr/bin/chromium` on demand with the image's default flags, and they have no debugging port (P-34; P-28 showed it opening). The build fails if `base.conf` lacks a listed program or the result has any other. `start-vnc-wsl.sh` makes the same checks as `start-vnc.sh`, then starts `Xvnc :99 -rfbport -1 -rfbunixpath /run/autobyteus/vnc.sock -rfbunixmode 0600 -SecurityTypes=None`: the screen is on a private Linux socket of `vncuser`, with no TCP port (P-29). There is no `server-wsl.conf`: `autobyteus-wsl-start` runs the starter itself (DS-B2). supervisord's control socket is root-only (0700);
     - installs `autobyteus-wsl-start` in `/usr/local/bin`.
  2. `docker create` a container from it, then `docker export` it, piped through `tar --delete .dockerenv` (the member's name in an export has no `./`; P-25) and gzip. The proof is the archive's own listing (`tar -tzf … | grep -x .dockerenv` finds nothing). A container started from the archive gets a fresh `/.dockerenv` from Docker, so `check-archive.sh` removes it before its `runsInContainer()` check. The result is split into parts.
  3. `check-archive.sh`, before upload:
     - `/.dockerenv` absent;
     - `wsl.conf` as above;
     - `vncuser` has no sudo rule and is not in group `sudo`, and is in group `kvm`;
     - `desktop-wsl.conf` starts Xvnc with `-rfbport -1` and the socket, and its programs are exactly the allowlist above (CR-9);
     - **the listeners (CR-9):** in a container from the joined archive, the desktop and the server started as in DS-B2 and a sign-in page opened through `open-vnc-browser-url.sh`, `ss -ltnH` shows TCP listeners of the server's `node` process only, each on `127.0.0.1` (its port and its own loopback listeners, each named in the check with its owner by the implementation), and nothing on 9222, 9223, 5900 or 6080. A listener of any other process fails the check;
     - the unpacked size measured (`unpackedBytes`);
     - in a container from the joined archive, with no `.dockerenv` and run as `vncuser`, the server's `runsInContainer()` gives `false`, and its extension availability for a `computer-engine` entry with `linux-x64` gives no reason.
- **The environment** (`docker export` drops the image's `ENV`, AR-007):
  - `autobyteus-wsl-start` builds two environments from fixed lists, never from what it inherited (IR4-F1):
    - **the desktop's** (supervisord and its programs): `PATH`, `HOME=/home/vncuser`, `XDG_RUNTIME_DIR=/run/user/1000`, `DISPLAY=:99`, `LANG`;
    - **the starter's**: the same, plus the server's environment as the image's own supervisor file sets it (`NODE_ENV=production`, `BROWSER=/usr/local/bin/open-vnc-browser-url.sh`, `AUTOBYTEUS_DATA_DIR=/home/autobyteus/data`, `AUTOBYTEUS_NODE_DESKTOP_SOCKET=/run/autobyteus/vnc.sock`), the desktop's values from WSLENV (DS-B2 step 3), `AUTOBYTEUS_BIND_HOST` and `AUTOBYTEUS_WSL_NETWORKING` (DS-B12), and the launch credential (DS-B2, never in any other environment).
  - It writes `<data>/.env` when it is missing, as `entrypoint.sh` does (B.8 DS-B2).

### C-W2: the desktop's Windows shared folders, `<userData>/windows-shared-folders.json`

```json
{ "folders": [{ "windowsPath": "D:\\Tax 2025", "writable": false }] }
```

- This is the **only** source of what the Linux may see of Windows (REQ-B3). It lives on the Windows side, outside the Linux. AutoByteus-Shared is not in it: it is always mounted read, write.
- `WindowsSharedFolders` alone writes it, on a step of DS-B3. `WindowsSharedFolders.shareArguments` reads it at each Linux start.
- A missing file means no added folders. An unreadable one mounts nothing added, is logged, and is not rewritten until the user changes the list.

### C-W3: where a Windows folder appears in the Linux (`windowsPaths`)

- `linuxPathOf('D:\\Tax 2025')` gives `/mnt/d/Tax 2025`: the drive letter in lower case, then the path with `/`.
- AutoByteus-Shared (`%USERPROFILE%\AutoByteus-Shared`) gives `/home/vncuser/AutoByteus-Shared`, which is core's `sharedRootPath(home)` for the server's `HOME`.
- `windowsPathOf` is the reverse, for display and Open. It gives `null` for a Linux path outside these.
- `linuxPathFor(windowsPath, folders)` maps a picked folder: the Linux path when the folder is AutoByteus-Shared, a C-W2 folder, or inside one; otherwise `null`.
- `/mnt/<drive>/…` is WSL's own convention, and it is already a place where core allows "Read, write" (`canBeWritable`), so core needs no change.

### C-W4: the setup's place

- The Linux is the WSL distribution **`AutoByteus`**, imported at `<drive>:\AutoByteus\Linux`.
- The parts and the joined archive go to `<drive>:\AutoByteus\downloads` and are deleted after the import.
- The drive is read back from WSL's own record (`HKCU\Software\Microsoft\Windows\CurrentVersion\Lxss\{guid}\BasePath` for `DistributionName = AutoByteus`). No copy of it is kept.
- **The test profile (IR-005):** the distribution's name and folder come from the launch profile, never fixed in code. Production: `AutoByteus` at `<drive>:\AutoByteus`. The `e2e` profile (`AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE=e2e`): `AutoByteus-E2E-<id>` at `<profile data root>\AutoByteus-E2E-<id>`, on the data root's drive only (no drive choice), where `<id>` is a stable digest of the canonical test data root. On the founder's PC the data root is under `D:\autobyteus-test`, so everything stays inside the place DEC-003 allows. C-W2 and the AutoByteus-Shared folder under the profile's data root and its port. So a test run sets up, starts, stops and removes its own Linux and never touches the user's. Every `WslHost` call takes the name from one place (`windowsDistribution(profile)`); a test checks that no call in the `e2e` profile names `AutoByteus`. Two things are WSL-wide in any profile and stay user actions only: `your-autobyteus:restart-wsl` (`wsl --shutdown`) and `.wslconfig`.

### C-W5: the messages between the desktop and the window (AR-005)

The preload exposes each one on `window.electronAPI`. The renderer is the only reader, and the desktop the only writer of the answers.

| Channel (`ipcRenderer.invoke` / event) | Request | Answer / payload | Writer → reader | Example |
| --- | --- | --- | --- | --- |
| `get-window-context` (existing, one field added) | — | `{ …, nodeSharesThisComputer: boolean }`: `true` on Mac and Linux, `false` on Windows, for the `embedded-local` window only | `electronApplication` → `windowNodeContextStore` | `{ entryId: 'embedded-local', nodeSharesThisComputer: false }` |
| `windows-setup:get-state` / event `windows-setup:state` | — | `WindowsSetupState` (below) | `WindowsSetup` → `windowsSetupStore` | below |
| `windows-setup:choose-drive` | `{ drive: 'D' }` | `WindowsSetupState` | renderer → `WindowsSetup` | — |
| `windows-setup:act` | `{ action: 'turnOnWsl' \| 'tryAgain' \| 'checkAgain' \| 'restartNow' \| 'later' }` | `WindowsSetupState` | renderer → `WindowsSetup` | `{ action: 'tryAgain' }` |
| `your-autobyteus:get-info` | — | `{ version: string, drive: string, diskBytes: number, wslNetworkingRequested: 'mirrored' \| 'nat', wslConfigNewerThanVm: boolean }` | `WindowsServerManager` + `WslHost` → `ComputersManager.vue` (version, drive, disk), `WslNetworkSetupCard.vue` (the two networking fields: the restart line, AR-018) | `{ version: '1.5.17', drive: 'D', diskBytes: 6012000000, wslNetworkingRequested: 'mirrored', wslConfigNewerThanVm: true }` |
| `your-autobyteus:restart-wsl` | — | `{ ok: true }` or `{ ok: false, code: 'STOP_FAILED' \| 'SHUTDOWN_FAILED' \| 'START_FAILED', detail }` | the setup card → `WindowsServerManager.restartWsl` (DS-B12) | `{ ok: true }` |
| `get-server-status` / existing status events | — | existing `ServerStatus`, plus `'updating'` with `targetVersion` | `WindowsServerManager` → `serverStore` | `{ status: 'updating', targetVersion: '1.5.17' }` |
| `restart-server` (existing) | — | existing | renderer → `WindowsServerManager.restart` | — |
| `windows-shared-folders:pick` | `{ purpose: 'add' }` | `{ outcome: 'picked', windowsPath, linuxPath }`, `{ outcome: 'canceled' }` or `{ outcome: 'refused', code, windowsPath }` | `WindowsSharedFolders` → `windowsSharedFoldersStore` | `{ outcome: 'picked', windowsPath: 'D:\\Tax 2025', linuxPath: '/mnt/d/Tax 2025' }` |
| `windows-shared-folders:mount` | `{ windowsPath, writable }` | `{ ok: true }` or `{ ok: false, code: 'MOUNT_FAILED', detail }` | same | — |
| `windows-shared-folders:unmount` | `{ windowsPath }` | `{ ok: true, lazy: boolean }` or `{ ok: false, code: 'UNMOUNT_FAILED', detail }` | same | `{ ok: true, lazy: true }` |
| `windows-shared-folders:list` (IR4-F2) | — | `{ ok: true, folders: [{ windowsPath, linuxPath, writable, implicit? }] }` (AutoByteus-Shared first, `implicit: true`, for its Windows path; it is never written to C-W2) or `{ ok: false, code: 'RECORD_UNREADABLE', detail }` | same (C-W2) → `windowsSharedFoldersStore` (the load check) | `{ ok: true, folders: [{ windowsPath: 'D:\\Tax 2025', linuxPath: '/mnt/d/Tax 2025', writable: false }] }` |
| `this-computer:addresses` (IR4-F4) | — | `{ addresses: string[] }` on Windows: the PC's own interface addresses (`os.networkInterfaces()`, not internal, lower case); `{ addresses: null }` elsewhere | `electronApplication` → `phoneAccessStore` | `{ addresses: ['192.168.2.137', '100.101.102.103', 'fe80::1c2b:…'] }` |
| `windows-shared-folders:record` | `{ windowsPath, writable }` or `{ windowsPath, remove: true }` | `{ ok: true }` or `{ ok: false, code: 'RECORD_FAILED', detail }` | same | — |
| `show-folder-dialog` (existing, Windows answer added) | — | `{ canceled: false, path: <Linux path> }`, `{ canceled: true, path: null }`, or on Windows `{ canceled: true, path: null, refused: 'NOT_SHARED', windowsPath }` | `electronApplication` (with `windowsPaths.linuxPathFor`) → `pickFolderPath` | `{ canceled: true, path: null, refused: 'NOT_SHARED', windowsPath: 'C:\\code\\app' }` |
| `reset-server-data` (existing) | — | on Windows `{ success: false, error: 'NOT_ON_WINDOWS' }`; the button is not shown there | — | — |

`WindowsSetupState`:

```json
{
  "step": "download",
  "status": "running",
  "steps": { "wsl": "done", "download": "running", "setUp": "waiting", "start": "waiting" },
  "progress": { "doneBytes": 812000000, "totalBytes": 2481000000 },
  "drives": [
    { "letter": "D", "freeBytes": 118000000000, "fits": true },
    { "letter": "C", "freeBytes": 18900000000, "fits": false, "reason": "C_WOULD_KEEP_LESS_THAN_10_GB" }
  ],
  "drive": "D",
  "failure": null,
  "freshlySetUp": false
}
```

- `step`: one of `check`, `wsl`, `download`, `setUp`, `start`, `ready`.
- `status`: `running`, `needsUser`, `failed` or `done`.
- `failure` codes (each with `detail` and a screen in the integrated design, UC-B8):
  - `WINDOWS_TOO_OLD`, `NOT_X64`, `VIRTUALIZATION_OFF`, `WSL_PROMPT_REFUSED`, `RESTART_PENDING`, `NO_DRIVE_FITS`;
  - `DOWNLOAD_FAILED`, `ARCHIVE_MISMATCH`, `IMPORT_FAILED`, `C_BELOW_5_GB`, `START_FAILED`.
- `freshlySetUp` is `true` only in the app session that completed `setUp`. AR-002 uses it.
- `restartNow` (SR-017) is the user's own click on "Restart now" and nothing else. `WindowsSetup` accepts it only while `failure.code` is `RESTART_PENDING` (otherwise it answers the state unchanged and logs it), then restarts Windows (`shutdown.exe /r /t 0`, the user's own right; no elevation). `later` leaves the `RunOnce` entry, so setup continues after the user's own restart. No other action, and no code path, restarts the PC.

**Refusal codes** of `windows-shared-folders:pick`, each with 808's kind of reason text (B.9):
- `PROFILE_OR_ROOT`, `SYSTEM_FOLDER`, `APP_DATA`, `CREDENTIALS`;
- `OURS`, `ALREADY_SHARED`, `OVERLAPS_SHARED`, `NOT_A_FOLDER`.

**Validation (walks; the prototype is P-17…P-27):**

| UC | Step | Reads | Writes | Served |
| --- | --- | --- | --- | --- |
| UC-B1 | space check | C-W1 `bytes`, `unpackedBytes`; free space per drive | C-W5 state | Yes |
| UC-B1 | download, check, join, import | C-W1 parts | `<drive>:\AutoByteus\Linux` (C-W4) | Yes (P-18: 27 s import; W-01: tar.gz import) |
| UC-B1 | prepare, start | the credential on stdin, C-W2 (empty), AutoByteus-Shared | `/run/autobyteus`, `/run/user/1000`, bind mount, mounts; supervisord and the desktop; the starter | Yes (P-26, P-28; P-32 for stdin) |
| UC-B11 | a runtime sign-in; the Computers area | `BROWSER`, `:99`; core's node desktop rule | — | Yes (P-28; existing node-desktop path) |
| UC-B1 | engine install | `freshlySetUp`, the node's extension list | the node (core's install) | Yes (existing `InstallExtension`) |
| UC-B3 | later opening | WSL's record | — | Yes |
| UC-B3 | app updated | node version (C1 status) vs app version | node-update (C1) | Yes (P-26 preconditions; a real update in validation) |
| UC-B4/B5 | Add folder | picker, C-W2 | mount, core's list, C-W2 | Yes |
| UC-B4/B5 | an agent adds a folder through the node | core's list | — (no mount) | Yes: the folder shows missing; the wall holds |
| UC-B10 | open a node file, drop a file, pick a workspace folder | `nodeSharesThisComputer`, C-W3 | — | Yes (existing routes of other windows) |
| UC-B7 | uninstall Remove | WSL's record | unregister, delete the folder | Yes |

## B.7 Persisted Data Decision

- Mac and Linux: `Not Affected`.
- Windows, the native node's data (`~/.autobyteus/server-data` of 1.5.8 and before): `Not Affected`. It is left untouched and not read (DEC-013). The Windows app no longer creates it: `AppDataService`'s first-run setup moves to `NativeServerManager` (B.11), and `reset-server-data` refuses on Windows.
- New: C-W2, with no earlier shape. No migration.
- The Linux's own data (`/home/autobyteus/data`) is the node's, read as any Docker node's (Data Migration Guideline unchanged).

## B.8 Spines

| ID | Scope | UC | Start → End | Governing owner |
| --- | --- | --- | --- | --- |
| DS-B1 | Primary | UC-B1, UC-B2, UC-B8 | App opens, Linux not set up → "set up" | `WindowsSetup`, driven by the composition |
| DS-B2 | Primary | UC-B1, UC-B3 | Linux set up → window shows Your AutoByteus | the composition (`electronApplication`) → `WindowsServerManager.start` (the root start script) |
| DS-B3 | Primary | UC-B4, UC-B5 | Add folder / access / Remove → mounted, listed, recorded | `windowsSharedFoldersStore` (renderer) |
| DS-B4 | Primary | UC-B3 | Node answers, at another version than the app → at the app's version | `WindowsServerManager`, with `nodeUpdateClient` over C1 |
| DS-B5 | Primary | UC-B3, UC-B5, REQ-B6 | Quit / Restart → node stopped (and started again) | `WindowsServerManager.stop` |
| DS-B6 | Passing through | UC-B6 | Agent `create_computer` → computer runs | core `ComputerManager` + Linux engine (unchanged) |
| DS-B7 | Primary | UC-B7 | Uninstall → Remove or Keep | installer script |
| DS-B8 | Bounded local | DS-B1 | `check → drive → wsl → download → setUp → ready`, each step resumable | `WindowsSetup` |
| DS-B9 | Bounded local | DS-B2, DS-B5 | the held `wsl.exe` process (root start script → the starter as `vncuser`; the desktop's supervisord beside it): start, ready, exit | `WslHost` (mechanism), `WindowsServerManager` (policy) |
| DS-B10 | Primary | UC-B1 | First start ready → the Computer Engine installed and turned on | `useFirstStartEngineInstall` (renderer) |
| DS-B11 | Primary | UC-B11 | A runtime sign-in → a page in Your AutoByteus's browser → the user finishes it on its screen in the Computers area | the image's sign-in path (unchanged) |

**DS-B1 (first start):**
- `electronApplication` on win32 calls `windowsSetup.ensureSetUp()`. It returns when the `AutoByteus` distribution exists, at once on later openings.
- The window shows the first-start screen (UIS-W1) from C-W5 state. The steps:
  - **check** (DEC-021: kept because each is one simple call): the Windows build from `os.release()` (≥ 22000); the processor from `os.machine()` (`x86_64`; it reports the real processor also when an x64 app runs emulated on Arm); virtualization from one CIM query (`Win32_ComputerSystem.HypervisorPresent`, else `Win32_Processor.VirtualizationFirmwareEnabled`). A query that gives no answer does not stop the setup: it goes on, and a later step's failure line says why (below). Otherwise the UC-B8 screen.
  - **drive**: the space rule with C-W1.
  - **wsl**: `wsl --status`. When it is off, `wsl --install --no-distribution` runs elevated (Windows' prompt), plus a `RunOnce` entry so the app opens after sign-in (`RESTART_PENDING`).
  - **download**: `WslArchive.fetch`, part by part with SHA-256, then joined and checked.
  - **setUp**: C: checked again (≥ 5 GB free after the import); `WslHost.import`; the downloads deleted. `freshlySetUp = true`.
- `ensureSetUp` then returns, and the composition continues with DS-B2. `WindowsSetup` does not start the node.

**DS-B2 (each opening):**
- `electronApplication` on win32 calls `serverManager.startServer()` (`WindowsServerManager`), then the window loads.
- `WindowsServerManager.start`:
  0. **The port check for a WSL node (CR-17):** `WindowsServerManager` overrides the base's `waitForPortToBeFree`. The base's check (an exclusive bind of `127.0.0.1` and `0.0.0.0` on Windows, `backendPortAvailability.ts`) is for a server on this computer; for a node in WSL, Windows can refuse that bind while the VM is up even though nothing holds the port, and the Linux can still bind and serve it (B-REPRO-009-guest-bind; the refusal lasted more than 8 minutes after the mirrored switch). "Busy" on Windows therefore means **a Windows program listening on the port**, read in a way that does not depend on Windows' display language (AR-024):
    - `netstat.exe -ano -p TCP` and `-p TCPv6` (5 s limit each). A listening row is recognized by its fields, never by the localized state word: a `TCP` row whose local address ends in `:<port>` and whose foreign address is `0.0.0.0:0` or `[::]:0`; its pid is the last column.
    - Each pid's image: `tasklist.exe /FI "PID eq <pid>" /FO CSV /NH`, first CSV field only (5 s limit). WSL's own (`wslrelay.exe`, `wslservice.exe`, `wslhost.exe`, compared case-insensitively) do not count.
    - **Failure rule:** a `netstat` read that fails or times out is logged and counts as nothing found, so the Linux decides (the starter's bind probe and the server's error). A pid whose image cannot be read counts as a foreign holder, named by its pid only.
    - **The refusal reuses the existing contract (AR-025):** `PortConflictError` (`electron/server/backendPortAvailability.ts`) with its `PortConflictDiagnostic` (`types/serverStatus.ts`): `kind: 'port-conflict'`, the port, `owners: [{ pid, executable? }]`, `inspection: 'available'`, `observedAt`. So the window shows the existing "Backend port {port} is in use" and its owner details, as on Mac and Linux. On the Windows screens (`WindowsSetup.vue`, `WindowsFirstStartView.vue`), which offer Try again and Restart AutoByteus but no Restart Server, `PortConflictDetails.vue` shows a Windows variant of its guidance that names **the screen's own button** (O-1, IR-013; copy under DEC-009). Its prop is that button's label: `WindowsSetup.vue` passes `windowsSetup.notAnswering.restart` ("Restart AutoByteus" / "重启 AutoByteus"), `WindowsFirstStartView.vue` passes `windowsFirstStart.tryAgain` ("Try again" / "重试"); `ServerLoading.vue` passes none and keeps the original. `server.conflict.guidanceWindows`: "AutoByteus cannot stop another application’s listener. Verify which application owns this port, stop or reconfigure it, then click {button}. The identity shown is a current snapshot, not permission to stop an unfamiliar process." / "AutoByteus 无法停止其他应用的监听进程。请先确认占用端口的应用，停止该应用或更改其配置，然后点击“{button}”。这里显示的身份信息只是当前快照，请勿据此停止不熟悉的进程。" `electron/windows/windowsPortHolder.ts` returns owners in that shape and imports nothing from `electron/server`; `WindowsServerManager` turns them into the error. `portOwnerInspector.ts` stays darwin/linux.
    Nothing found → the start runs, and the Linux decides with the starter's bind probe (DS-B12 part 2) and the server's own error.
    - **Accepted residual:** under NAT, a failed `netstat` read together with a real Windows holder of the port lets the start run while the desktop's health checks reach that program; the window stays on Starting with the `takingLonger` note, and Restart or the logs lead on. A failed read is rare, and a foreign program on AutoByteus's port rarer. The same check runs for every start: the first opening, Restart Server, Restart AutoByteus, `restart-wsl`, in NAT and in mirrored mode. It needs no administrator rights. Tests: the parser (IPv4, IPv6, other ports, `TIME_WAIT` and established rows, a localized state word such as `ABHÖREN`, a WSL owner in any letter case, a foreign owner, pid 4, a `tasklist` answer with no CSV row → pid only, a failed or timed-out read → nothing found), and the manager's start path using it instead of the base's check and raising `PortConflictError`.
  1. **The start rule**, in `WindowsServerManager.prepareStart()`, before the port check: if `http://localhost:<port>/rest/health` answers, an earlier node still runs (P-24). Run DS-B5's stop on it first.
  2. Hold `wsl.exe -d AutoByteus -u root --exec /usr/local/bin/autobyteus-wsl-start <share arguments>`. `WindowsSharedFolders.shareArguments()` gives the arguments from C-W2, each a separate argument: `--share rw <windowsPath> <linuxPath>` for AutoByteus-Shared, and `--share ro|rw <windowsPath> <linuxPath>` for each C-W2 folder.
  3. The environment goes by name through `WSLENV`, never on the command line:
     - `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1`;
     - `AUTOBYTEUS_SERVER_HOST=http://localhost:<port>`, `AUTOBYTEUS_SERVER_PORT`;
     - (not from the desktop: `autobyteus-wsl-start` sets `AUTOBYTEUS_BIND_HOST` and `AUTOBYTEUS_WSL_NETWORKING` itself from the running mode, DS-B12).

     The browser bridge's overrides are not passed, so agents get no browser bridge, as on a Docker node (DEC-018). `ELECTRON_RUN_AS_NODE` is not passed.
  3a. **The launch credential (NA-5, NA-15; IR4-F1)** is not in WSLENV. Right after spawning the held process, `WindowsServerManager` writes it as the first line of the process's stdin (`wsl.exe` hands stdin to the Linux program, P-32), then ends stdin. It is never in an argument, a file or a log. It is fresh at each start, as on the Mac.
  4. Wait for `/rest/health` on `localhost` (the base manager's `waitForServerReady`). The held process's stdout and stderr go to the desktop's log, as today's native output does.
  5. DS-B4.
- **`autobyteus-wsl-start`**, as root (P-26, P-28):
  - reads the credential with the shell's own `read` (`IFS= read -r -t 10`, a trailing `\r` dropped), into a variable it does not export. With no line within 10 s it exits 3 (`NO_LAUNCH_CREDENTIAL`), which the desktop reports as `START_FAILED`. Short root calls (`--share`, `--unshare`, `--stop`) read nothing;
  - `mkdir -p /run/autobyteus /run/user/1000`, owned by `vncuser`, mode 0700;
  - WSL mounts its own read-only `/tmp/.X11-unix` (WSLg) in every Linux (P-28). The script unmounts it in this Linux only (`umount`, else `umount -l`), then makes the folder with mode 1777, which `start-vnc.sh` requires. No Windows or global WSL setting changes;
  - it removes WSLg's variables (`WAYLAND_DISPLAY`, `PULSE_SERVER`, `DISPLAY=:0`) from the environment it hands to supervisord, so the node's programs use only `:99`;
  - bind-mounts `/home/autobyteus/server-packages` on itself unless it is already its own mount;
  - `chown vncuser:vncuser` on `/home/autobyteus`, `data` and `server-packages` (not recursive);
  - **detaches what an earlier session left (IR4-F2):** a restart without the Linux stopping keeps its mount namespace (P-23, P-26). So, before mounting, it acts **only on the paths it owns** (AR-019): the drive folders `/mnt/[a-z]` of C-W3 and the AutoByteus-Shared mount point. WSL's own `/mnt/wsl` (shared by every distribution, used by Docker Desktop and `wsl --mount`) and `/mnt/wslg` are there too, even with automount off (P-33), and are never touched. It unmounts every mount whose mount point is the AutoByteus-Shared folder or lies under `/mnt/[a-z]/` (from `/proc/self/mounts`; `umount`, else `umount -l`), then removes empty folders with `find /mnt/[a-z] -xdev -mindepth 1 -depth -type d -empty -delete`. Each `/mnt/[a-z]` and every mount point it makes is root's, mode 0755 (it sets that at each start; P-33 found `/mnt/c` and `/mnt/d` at 0777), so nothing of `vncuser` can write into one while it is not mounted, and they are always empty then;
  - for each share: makes its mount point (root, 0755, remembering which folders it made), then `mount -t drvfs "$win" "$linux" -o <ro|rw>,uid=1000,gid=1000`. **A share that fails** is reported on stdout as one JSON line `{"share": ..., "error": ...}`, and the folders it made are removed again, deepest first, so its Linux path does not exist and core's `presentPath` shows it missing (808's state; IMP-15 F2 shows a plain folder would read as present). The others continue, and the desktop logs it;
  - **AutoByteus-Shared's mount point (CR-13):** only this script makes it: `/home/vncuser/AutoByteus-Shared`, root's, mode 0755, then the drvfs mount on it (pinned as the subshell's working folder, as today). Its parent is `vncuser`'s home, so after `clear_previous` the name can hold something `vncuser` left there. Before mounting, the script makes the name right, acting on the name and never through it:
    - a real folder of root, mode 0755 and empty: used as it is;
    - an empty folder of another owner: removed (`rmdir`, which never follows a link) and made again;
    - anything else (a link, a file, a folder with files): renamed aside in the same home to `AutoByteus-Shared.moved-<UTC time>` (`mv -nT`: a rename of the name; a link is moved as a link, never followed), then the folder is made. The JSON line reports it (`{"share": ..., "movedAside": "<name>"}`), and the desktop logs it. Nothing is deleted.
    If something replaces the name between these steps, the pinned check refuses, as today; the share is then missing (below) and the next start tries again. No other part makes this folder: core does not make it on a WSL node (DS-B3a). The Windows folder itself is made by the desktop before each start, as today (`ensureSharedRoot`).
  - exports `AUTOBYTEUS_SHARED_ROOT_FROM_HOST=1` to the starter, with the network variables below; the server's environment inherits it (DS-B3a);
  - reads the running network mode with `wslinfo --networking-mode` (P-31): `mirrored` exports `AUTOBYTEUS_WSL_NETWORKING=mirrored` and `AUTOBYTEUS_BIND_HOST=0.0.0.0`; any other answer, or none, exports `nat` and `127.0.0.1`;
  - writes `<data>/.env` when it is missing;
  - **the desktop:** if a supervisord from an earlier session still runs (`/var/run/supervisord.pid` alive), it stops it first (SIGTERM, up to 15 s). Then it starts `/usr/local/bin/supervisord -c /etc/supervisor/wsl/supervisord.conf` (the image's path, P-28) in the background, with the desktop's environment (C-W1). It runs the image's desktop as `vncuser`: dbus, TigerVNC on `:99` with RFB on `/run/autobyteus/vnc.sock`, Xfce. The credential does not exist in that environment, so no desktop program, nor anything started from the desktop (a sign-in browser, a terminal), can inherit it;
  - **the starter:** it writes its own pid to `/run/autobyteus-root/starter.pid` (AR-019): a folder of root, mode 0700, made at each start, that no `vncuser` program can reach (`/run/autobyteus` is `vncuser`'s, and a link left there would redirect root's write). The file is written without following links (a new file, `O_NOFOLLOW`, replacing the old one by rename in that folder). Then it exports the credential into the starter's environment (C-W1) only now, and `exec`s `setpriv --reuid=1000 --regid=1000 --init-groups <node> <starter> --launch-credential-from-env` with stdin from `/dev/null`. The held `wsl.exe` process is now the starter, running as `vncuser`.
  - **The starter's part (image change, additive; IR4-F1, IR4-F3):** with `--launch-credential-from-env`, the starter takes `AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL` out of its own `process.env` before any of its other modules load, and keeps it in memory. The flag belongs to `starter.mjs`, the entry (`cli.mjs` is the host-command client). ESM loads static imports first, so the shape is a small entry module that reads and deletes the variable and then imports the starter dynamically, handing it the held value (AR-020). `server-supervisor.mjs` `start()` adds it to the server's spawn environment only, so its other children (`tar`, the self-check, which builds its own environment) never get it, and the server's intake removes it as today (NA-15). Each server it starts (the first, a switch to an updated package, a rollback) gets it again, so the desktop keeps its owner access across an in-place update without a new handoff. Without the flag (every Docker node) nothing changes.
  - **The release a server runs (IR4-F3):** `server-supervisor.mjs` `start()` also sets `AUTOBYTEUS_RELEASE_VERSION=<serverPackage.version>` in the server's spawn environment, for every starter-run server. The starter is the one owner of which package runs: it is right at first start, after an in-place switch, after a rollback, and after a failed update when Continue opens the older node. Core's `computerNodeImage` reads it as today, so a computer "With AutoByteus" gets `autobyteus/autobyteus-server:<the running server's version>`. The app's version is not forwarded (it differs after a failed update). On a Docker node the value is new but has no reader there: `computerNodeImage` is not reached, because the engine is not offered in a container, and `embeddedServerVersionFromEnvironment` is read only without a starter.
  - **If the starter exits by itself**, the held process ends. `WindowsServerManager` treats it as its node's exit, as the Mac's manager does: the window shows "AutoByteus isn't responding" with Restart, which runs DS-B5 then DS-B2 with a new credential. supervisord does not restart the starter (it is not its program).
- **The wall** (REQ-B3):
  - root runs only this script and supervisord, with fixed files from the archive; the starter drops to `vncuser` before it runs;
  - supervisord's control socket is root-only;
  - the node, its agents and the desktop run as `vncuser`, with no sudo, no interop and no automount, and cannot mount (P-22, P-28);
  - the only TCP listeners in the Linux are the server's own on `127.0.0.1`: its port, which checks its credentials as today, and its own loopback listeners, as on a Mac's embedded node (WSL forwards them to Windows `localhost`, the same reach that local programs have on a Mac). No desktop program listens on TCP: the screen is on a Unix socket (P-29), and no Chromium debugging port, relay or web VNC port runs (CR-9). WSL's own DNS listener (`10.255.255.254:53`) is in every WSL Linux and is WSL's, not ours. In mirrored mode only the server's port moves to `0.0.0.0`; the check above requires its other listeners to stay on `127.0.0.1`.
  - Residual (NA-15, as on Mac and Linux today): NA-15 is about inheritance. A program running as the node's own user can still read the starter's and the server's starting environment in `/proc/<pid>/environ` (P-32: a removed variable stays visible there), and can use the node's local control socket (NA-5, mode 0600 of that user). This is the same on every platform's embedded node, so it is FU-792-07, not this ticket's.
  - Residual: WSLg's `/mnt/wslg` sockets would let a Linux program show a window on the Windows desktop. They give no file access, and `guiApplications` is a global `.wslconfig` setting, so it is left as is (W-10).

**DS-B3 (Shared folders on Windows; one owner, `windowsSharedFoldersStore`; AR-009; order revised for IR4-F2):**
- **The rule:** C-W2 is the desktop's grant and the only thing a Linux start mounts. At every step boundary it is **never wider than core's list**, in folders or in access. So C-W2 **narrows first** (before core, which cannot be undone for Remove: core's remove makes kept computers forget the folder, `computer-composition.ts` l.92) and **widens last** (after core). An app that ends at any step boundary leaves the Linux with no more than what the rows show; at worst a row shows more than the Linux has, which the user sees (Missing, or a Read, write folder the Linux mounts read-only) and which the window corrects at its next load (below).
- **Add:**
  1. `pick`: the system picker and the refusals. A refusal shows its reason, and nothing changes.
  2. `mount` (the folder with the chosen access).
  3. Core's existing add (`/mnt/d/…`, access).
  4. `record` (C-W2), last: the grant widens last.

  Failures:
  - At 2: shown, nothing else changed.
  - At 3: `unmount`, then core's refusal is shown. C-W2 is unchanged.
  - At 4: core's remove (just added: no computer has it yet), then `unmount`, then "Could not save the folder list: {detail}".
  - The app ends between 2 and 4: C-W2 does not have it, so the next start does not mount it. If core has it, its row shows Missing, and the user removes it or adds it again.
- **To read-only:**
  1. `record` read-only (narrow first). Fails → "Could not save the folder list: {detail}", nothing else changed.
  2. `mount` read-only.
  3. Core's access change to read. Fails → `mount` read-write and `record` read-write again, then core's refusal is shown. If that undo fails, the folder stays read-only in the Linux, and the row is corrected at the next load.
- **To read-write:**
  1. Core's access change to write. Fails → shown, nothing else changed.
  2. `mount` read-write. Fails → core back to read, the failure shown.
  3. `record` read-write (widen last). Fails → `mount` read-only, core back to read, "Could not save the folder list: {detail}".
- **Remove:**
  1. `record`: the folder leaves C-W2 (narrow first). Fails → "Could not save the folder list: {detail}", nothing else changed, and the row stays.
  2. Core's remove (808's Restart now / Later). Fails → `record` puts the folder back, and core's refusal is shown. If that undo fails, the folder is no longer mounted at the next start, and its row shows Missing then.
  3. `unmount`: `autobyteus-wsl-start --unshare <linuxPath>` (a short root call) tries `umount`, then `umount -l` when it is busy, for example a program in the Linux that still uses it, or a running computer that still shares it after "Later". Then it removes the mount point.
  - The lazy unmount detaches it at once for every new access. A program that holds it keeps it until it ends, and the row then shows "Removed. Your AutoByteus can still see this folder until it restarts." This is true because step 1 has already taken it out of C-W2, so the next start does not mount it, and the start detaches whatever an earlier session left (DS-B2).
- **Either access change:** 808's Restart now / Later applies to running computers, unchanged.
- **At each load of the Windows app's own window** (`windowsSharedFoldersStore`, IR4-F2): it reads C-W2 (`windows-shared-folders:list`, C-W5) and core's list. For a folder that core has as Read, write but C-W2 as read-only (an access change cut off between its steps), it sets core to read, so the row tells the truth. A core row that C-W2 lacks already shows Missing (nothing is mounted at its path). It never widens C-W2 or a mount. A failure here is logged and retried at the next load.
- `mount` uses `autobyteus-wsl-start --share ro|rw <windowsPath> <linuxPath>`, a short root call.
- **Paths** are always separate `--exec` arguments (`WslHost.asRoot(argv)`), never in a shell string. Node's `spawn` quotes each for Windows.

**DS-B3a (AutoByteus-Shared's state on a WSL node; CR-13):** the running Linux owns whether the share is there, as it owns the network mode (DS-B12).
- **Contract (core, additive):** `SharedFoldersView.sharedRoot` gains `missing: boolean`, the field added folders already have. Writer: `SharedFolders.view()`. Readers: `sharedFoldersStore` → `SharedFolderRow.vue`.
- **On a node started with `AUTOBYTEUS_SHARED_ROOT_FROM_HOST=1`** (only `autobyteus-wsl-start` sets it; composition reads it once and gives `SharedFolders` a `sharedRootFromHost` flag):
  - `view()` never makes the folder (no `ensureSharedRoot` there);
  - `missing` is `true` unless the path is a real folder (`lstat`, not a link) **and** `/proc/self/mountinfo` has a mount whose mount point is exactly that path. The server runs in the script's mount namespace, so it sees what the script mounted;
  - a missing root is treated as a missing added folder is today: not offered to a computer, with 808's refusal.
- **Everywhere else** nothing changes: core makes the folder in the user's home, and `missing` is `false`.
- **The row (Windows own window, `kind === 'shared'` and `missing`):** the existing Missing pill and the greyed icon, no access choice. The path line reads "{path} · not shared right now" instead of "always shared", and the hint to put files there is replaced by: "Your AutoByteus could not share this folder when it started. Restart Your AutoByteus from its ⋯ menu to try again." Copy decided under DEC-009:
  - `sharedFolders.rootNotShared`: "not shared right now" / "当前未共享";
  - `sharedFolders.rootNotSharedHelp`: "Your AutoByteus could not share this folder when it started. Restart Your AutoByteus from its ⋯ menu to try again." / "你的 AutoByteus 启动时未能共享此文件夹。请在它的 ⋯ 菜单中重启你的 AutoByteus 再试一次。"
- **Recovery:** Restart (DS-B5, then DS-B2) runs the script again, which makes the name right (DS-B2) and mounts. The row reads the state again when the window reconnects.
- **Tests:** the script: a planted link (moved aside, folder made, mounted), a `vncuser` empty folder (replaced), a folder with files (moved aside), a drvfs failure (path absent, JSON line, nothing made by anyone else). Core: with the flag and no mount → `missing: true` and no folder made; mounted → `false`; a link at the path → `true`; without the flag → unchanged. The row: missing root shows the two lines and no access choice. API/E2E on the PC: the refused link and the drvfs failure show the row's state, and Restart recovers it.

**DS-B4 (follow the app's release):** after the node answers health, `WindowsServerManager` reads its version (`nodeUpdateClient`, C1 status).
- If it differs from the app's version: request C1's update to the app's version, and set the status to `updating` with `targetVersion`. The window shows "Updating AutoByteus to {v}…" (ServerLoading).
- The starter does C2–C4 in place: data copy, self-check, switch, confirm (P-26 shows its preconditions in this Linux).
- On success, the node answers at the new version and the window loads.
- On failure, the window shows "The update didn't finish" (B.12 item 5) with the starter's message, and the older node keeps running and is usable (Continue). The older node's server reports its own version (`AUTOBYTEUS_RELEASE_VERSION` from the starter, DS-B2), so its computers "With AutoByteus" use the older image. The next opening tries the update again.
- `NEEDS_NEW_IMAGE` (the archive's system level is too old) shows its message and is FU-792-01.

**DS-B5 (stop; quit, Restart, the start rule; AR-003). `WindowsServerManager.stop()`:**
1. `wsl.exe -d AutoByteus -u root --exec /usr/local/bin/autobyteus-wsl-start --stop`. It reads `/run/autobyteus-root/starter.pid` and signals that pid only if it is still the starter (its `/proc/<pid>/exe` is the image's `node`, its command line is the starter's entry, and its uid is `vncuser`'s; AR-019), else it skips to supervisord. It sends SIGTERM to the starter: the starter stops the server and ends with 0 (P-27), and the held process ends with it. It waits up to 130 s for that, then sends SIGTERM to supervisord (`/var/run/supervisord.pid`), whose desktop programs end, and supervisord exits 0 (P-28). **Then it ends every process of `vncuser` that is left (CR-12):** the desktop session starts daemons in their own sessions (`ssh-agent`, `gpg-agent` from `xfce4-session`, `xiccd` from autostart; P-35), which supervisord's stop never reaches. It sends SIGTERM by uid 1000 (`pkill -TERM -U 1000`), waits up to 5 s, then SIGKILL for any left. It acts by uid, never through a path (AR-019). `--start` does the same before it starts supervisord, so nothing of an earlier session stays.
2. Wait for the held process to exit, up to 150 s. `WindowsServerManager` sets its graceful-stop time to 150 s (the base's `gracefulShutdownTimeoutMs` is 20 s), and the quit path waits for it. Exit 0 is a clean stop. The node's shutdown stops its computers through the engine (808 UC-017, as on Linux).
3. On timeout or another exit code: `wsl.exe --terminate AutoByteus`, logged as a forced stop.

- **A hold already ended (CR-16):** `stop()` runs DS-B5 whenever this manager launched a hold whose stop it has not yet requested, even when the held process has already exited (a failed start, an exit after health): the desktop and any `vncuser` process outlive the starter. Nothing launched → no call; an exited child → no wait for it; a failed `--stop` → step 3. A healthy stop is never forced.
- **Quit** runs `stop()` from the desktop's existing shutdown path (`ServerShutdown` screen). With no process of ours left (step 1) and the last `wsl.exe` ended, WSL stops the Linux about 15 s later (P-23, measured with no desktop; P-35 shows that the desktop's own daemons kept it running until step 1 ended them). Kept computers come back stopped. A clean stop never needs `wsl --terminate`; that stays the forced path of step 3.
- **Restart** (Your AutoByteus ... → Restart, or ServerMonitor) is `stop()`, then DS-B2, with the reconnecting overlay (808 TR-011).
- **A start** that finds a node still answering runs steps 1–3 for it (DS-B2 step 1).
- The Node IPC stop (`requestGracefulStop`), `forceStop`'s `taskkill` and `stdio 'ipc'` are removed from `WindowsServerManager`.

**DS-B7 (uninstall):** NSIS uninstall asks Remove or Keep.
- Remove reads the drive from WSL's record, runs `wsl --unregister AutoByteus`, and deletes `<drive>:\AutoByteus` and C-W2.
- Keep leaves them for the next install.

**DS-B10 (the engine at first start; AR-002):** when the window first loads with `freshlySetUp = true`, it opens Settings → Extensions → Computer Engine (UXJ-W1). `useFirstStartEngineInstall` then:
1. Reads the node's extension list.
2. If `computer-engine` is not installed and has no `notAvailableReason`, it calls `extensionsStore.install('computer-engine')`, the existing `InstallExtension`, as the window's owner. The card shows Installing…, then the engine's own setup (808's card states).
3. If it is not available, nothing is installed. Two cases (CR-10): the catalog has an entry with no `linux-x64` build, or **no `computer-engine` entry at all** (the live catalog today, B-PC-005). The card shows its existing "not available" state either way, and the Your AutoByteus row and Shared folders are still shown (below).

**The Computer Engine card in the Windows app's own window (CR-10):** Your AutoByteus's row and Shared folders belong to Your AutoByteus, not to the engine: the row restarts the node, and Shared folders are the only way its agents see Windows folders (DS-B3; the folder picker's refusal points there). So in that window `ExtensionsManager.vue` always shows the Computer Engine card:
- from the catalog entry when there is one;
- otherwise from a fixed local description (`windowsEngineCardFallback`: id `computer-engine`, state `notAvailable`, shown with the card's existing unavailable pill). It offers no install. It lives only in the Windows own window's presentation, never in `extensionsStore`. The catalog's text is not there, and `extensions.card.notAvailable` needs a platform list, so it has three new message keys (IR-008, decided by the Solution Designer under DEC-009):
  - `extensions.computerEngine.name`: "Computer Engine" / "计算机引擎";
  - `extensions.computerEngine.summary`: "Runs computers for you and your agents." / "为你和你的智能体运行计算机。" (the opening of Product's Windows card description);
  - `extensions.computerEngine.notAvailableYet`: "The Computer Engine is not available for this computer yet." / "这台电脑暂时还不能使用计算机引擎。"

In both cases, whatever the engine's state, the card shows the Your AutoByteus row and the Shared folders list (`ComputerEnginePanels`' Shared folders part, now rendered for this window without an installed engine). The Computers list and New computer stay with the installed, turned-on engine, as on the Mac. Other windows and other platforms are unchanged: no entry means no card. Tests: a catalog with no entry, an entry without `linux-x64`, an installed engine turned off and on, each in the Windows own window and in a Mac window.
4. If the install fails, the card shows the existing failure with Try again.

It runs once per `freshlySetUp`. If the app is closed before it runs, the user installs from the card. Nothing is persisted for it.

**DS-B11 (runtime sign-in and the screen; DEC-018):** this is the Docker node's path, unchanged.
- A runtime's own sign-in (`codex login`, `grok login --oauth`) started by the server opens its page through `BROWSER`, in Chromium on `:99`. `sign-in-browser-availability.ts` sees `BROWSER` and `DISPLAY`, so the sign-in is offered.
- The window's Computers area shows Your AutoByteus's screen, because the node answers `GET /rest/node-desktop` with `available` (a starter-run server; `node-desktop-availability.ts`). Core's one rule gets one additive branch: a starter-run server whose environment has `AUTOBYTEUS_NODE_DESKTOP_SOCKET` has its node desktop at `{ path }`; otherwise at Docker's `127.0.0.1:5900`, as today. `DesktopTarget` becomes `{ host, port } | { path }`, and `DesktopStream` connects with `net.connect({ path })` for a path. The viewer's RFB bytes and View only filtering are unchanged. It is View only by default; the user switches to control to finish a sign-in.
- Agents browse in computers (808), as on a Docker node.

**DS-B12 (phones and other computers; DEC-019, DEC-020; AR-013, AR-015…AR-017):** configuration, not new networking code. Your AutoByteus uses no Docker; Docker nodes are for technical users (the founder, DEC-020).
- **The fact, one owner (AR-015):** the mode WSL is **running** in, read inside the Linux by `autobyteus-wsl-start` with `wslinfo --networking-mode` at each start (P-31). The setting in `.wslconfig` is only what the user asked for: WSL applies it after its VM restarts, and falls back to NAT where mirrored mode is not supported. The node carries the running mode as `AUTOBYTEUS_WSL_NETWORKING` and reports it to the window (below).
- **The requested setting:** `WindowsServerManager` reads `%USERPROFILE%\.wslconfig` (`networkingMode=mirrored` under `[wsl2]`) only to tell "saved, WSL restart needed" apart from "not set up". It answers `your-autobyteus:get-info` with `wslNetworkingRequested: 'mirrored' | 'nat'` (C-W5). The desktop never writes `.wslconfig` or a firewall rule (DEC-019: the user does).
- **"Saved" or "not turned on" (SR-019), with nothing remembered:** WSL reads `.wslconfig` when its VM starts. `WindowsServerManager` compares the file's modified time with the VM's start time (now minus `/proc/uptime`, read through a short root call; every WSL Linux shares the one VM kernel, so this is the VM's uptime) and answers `wslConfigNewerThanVm` in `your-autobyteus:get-info`. Requested `mirrored`, running `nat`: newer → "Saved. WSL needs a restart to use it"; not newer (the VM has started since the setting was saved, by our restart or the PC's) → "Windows did not turn on mirrored networking on this PC".
- **What the node reports (AR-016 item 1):** `GET /remote-access/network` gets one field, `wslNetworking: 'mirrored' | 'nat' | null` (`NodeNetwork`, `types/remoteAccess.ts`; server `node-network-service.ts` from `AUTOBYTEUS_WSL_NETWORKING`; `null` on every other node). With `nat`, the node also reports no local network, no Tailscale and no VPN addresses: its interfaces are WSL's internal `172.x` network, which no device can reach. With `mirrored`, the facts are the real interfaces (P-30), as on the Mac.
- **Mirrored, running:**
  - the node listens on `0.0.0.0`, as the Mac's embedded node does;
  - Phone access, pairing and today's "allow phones on this network" admission work unchanged. Devices arrive with their own address (mirrored mode is not a proxy; AC-B15 confirms it in the node's log);
  - the port is fixed (`backendPortAvailability.ts`), so the firewall rule stays valid.
- **The Wi-Fi way's readiness and Allow (AR-016 item 2; owner `utils/phoneAccess/phoneConnectionWays.ts`):** the PC cannot reach the node through its own Wi-Fi address (P-30), so a probe from the PC proves nothing. For a node reporting `wslNetworking: 'mirrored'` **seen from the PC itself (kind `embedded`)** (AR-018): a window on another computer (kind `remote`) keeps today's probe, which also catches a missing firewall rule; `local_container` is unchanged (its node reports `null`).
  - `local_network` is **ready** when the node reports a local-network address and that network is **allowed**; no probe from the PC is required.
  - When it is reported but **not allowed**, `wifiAllowOffer` offers Allow directly (it does not wait for a `network_refused` probe answer). Allow calls today's `PUT /remote-access/network/local-networks/<id>`.
  - The phone's own connection is the proof; the panel's "the phone could not connect" help adds "check the firewall step".
  - The Tailscale, VPN and company-address ways are checked as today.
- **NAT, running (the default):**
  - the node listens on `127.0.0.1` and reports no addresses;
  - **Phone access** (`stores/phoneAccessStore.ts`, `components/settings/phone/PhonesPanel.vue`): for `wslNetworking: 'nat'` it shows the setup card (below) instead of today's `no_network` state;
  - **local-network visibility and Allow** (`stores/privateNetworkNodesStore.ts` l.162 and l.312, `components/settings/nodes/LocalNetworkVisibility.vue`, `LocalAllowPrompt.vue`): for `nat` they show "Other devices on your Wi-Fi can't reach Your AutoByteus yet" with a link to the same setup card, and offer no Allow;
  - the private network (an extension) is not affected.
- **Docker nodes on the same PC (AR-017, DEC-020):** Phone access composes a `local_container` node's ways from the embedded node's facts (`phoneAccessStore.ts` l.170-182). On Windows those facts are Your AutoByteus's: with `nat` the panel shows the same setup card for the Docker node; with `mirrored` it composes the PC's real addresses, as today. One setup serves every node on the PC.
- **The card in a Docker node's window (SR-019):** Docker Desktop publishes a Docker node's port on Windows itself, so devices can already reach it, under NAT too; only AutoByteus's view of the PC's networks is missing. So in that window the card's lead says so ("AutoByteus can't see this PC's networks yet, so it can't list the ways to reach {name}. Do these steps once; they work for every AutoByteus on this PC."). The firewall step names **Your AutoByteus's port in every window**: the rule is for Your AutoByteus; a Docker node's published port needs no Hyper-V rule (Windows' own firewall applies to it, as today). A Docker node's ways without this setup are FU-792-08.
- **Recognizing a Docker node on this PC (IR4-F4):** `recognizeNodeKind` needs this computer's addresses. A Docker node added from its access code is at the PC's LAN or Tailscale address (`Commands.ps1` l.130-139), and under `nat` Your AutoByteus reports none. On Windows, the addresses come from the desktop instead: `this-computer:addresses` (C-W5), the PC's own interfaces as Windows sees them. `phoneAccessStore.readNetworkFacts` passes them as `thisComputerAddresses` when they are given, else `thisComputerAddressesOf(embeddedNetwork)` as today (Mac and Linux). They are used only for this comparison, never shown or advertised. A node elsewhere is at an address that is not one of the PC's, so it stays `remote`; loopback stays local. The ways a `local_container` node offers still come from Your AutoByteus's facts (above), so under `nat` it gets the setup card.
- **The setup card** (Phone access on Windows; the user runs the steps, DEC-019):
  1. "Add these two lines to `%USERPROFILE%\.wslconfig`: `[wsl2]` / `networkingMode=mirrored`" (Copy). Warning: "This changes networking for all of WSL on this PC, including Docker Desktop and your own Linux. Microsoft recommends it; you can undo it by removing the lines."
  2. "Allow AutoByteus in WSL's firewall: run this once in PowerShell as administrator: `New-NetFirewallHyperVRule -Name AutoByteus -DisplayName AutoByteus -Direction Inbound -VMCreatorId '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -Protocol TCP -LocalPorts <port>`" (Copy).
  3. "Restart WSL and AutoByteus" (button). When `wslNetworkingRequested` is `mirrored` but the node reports `nat`, the card says "Saved. WSL needs a restart to use it" above this button. If it still reports `nat` after the restart: "Windows did not turn on mirrored networking on this PC" (an unsupported build falls back to NAT).
- **The restart (AR-016 item 3):** C-W5 channel `your-autobyteus:restart-wsl` (writer: the setup card; reader: `windowsIpc` → `WindowsServerManager.restartWsl()`). Order:
  1. a confirmation in the window: "Your other WSL Linux programs and Docker Desktop will stop once";
  2. DS-B5's graceful stop (the node and its computers stop cleanly);
  3. `wsl.exe --shutdown`;
  4. DS-B2's start.

  The answer is `{ ok: true }` or `{ ok: false, code: 'STOP_FAILED' | 'SHUTDOWN_FAILED' | 'START_FAILED', detail }`.
- **The node's port across a stop (CR-15, P-36):** under NAT the desktop reaches the node through WSL's `localhost` relay, a Windows process listening on the node's port. If WSL stops while the desktop still holds connections to it, the relay closes first and its sockets keep that port on Windows: `FIN_WAIT_2` for as long as the desktop holds its side, then `TIME_WAIT` for about two minutes. In mirrored mode the Linux shares Windows' ports, so the server's bind fails (`EADDRINUSE`) until they are gone. If the desktop closes its connections first, the `TIME_WAIT` is on the desktop's own ports and the bind succeeds at once. A quick reopen after a mirrored quit binds at once (no relay). Two owners, two parts:
  1. **The desktop releases its own connections (`WindowsServerManager.stop()`, every path: Quit, Restart, `restart-wsl`, the start rule):** before DS-B5 step 1 it closes every connection the desktop holds to the node: `closeAllConnections()` on `session.defaultSession` (the window's requests and WebSockets) and on the `NODE_REQUEST_PARTITION` session (`nodeRequestFetch`), and the main process's own HTTP clients to the node (C1's `createNodeUpdateClient` fetch, and the `axios` health checks of `serverStatusManager.ts`, the preflight and `HealthChecker`, and the private-network proxy's polling of the embedded node) go through one keep-alive agent that `WindowsServerManager` owns and destroys at the same moments (AR-023, IR-011). The desktop closes from its own side: it does **not** send `Connection: close`, because then the node closes first and, under NAT, the relay's close leaves `TIME_WAIT` on the port (P-36). After the stop ends it does the same again, for a reconnect made meanwhile. A connection the node closes by itself can still leave such an entry: its idle keep-alive timeout, and **the window's open WebSockets, which `closeAllConnections()` does not close (Electron 42.11.16, B-REPRO-009-electron-websocket; CR-18)**. The node closes those at its stop, so a NAT → mirrored switch waits for the relay's `TIME_WAIT` (measured 119-120 s). This is accepted: it happens once per PC, when the user switches networking, and part 2 waits for it. Part 1 still spares the other connections. Closing the window's WebSockets from the client side is not designed: a WebSocket's closing handshake lets the server close the TCP connection first (RFC 6455 §7.1.1), so it would not move the `TIME_WAIT`. Other requests in flight fail once and retry, as on any reconnect.
  2. **The starter decides "port free" by the operation that must succeed (`server-process.mjs`, replacing `portInUse`):** a bind probe of the server's own host and port (`AUTOBYTEUS_BIND_HOST`, default `0.0.0.0`, as `node-starter.mjs` gives the server), closed at once. `EADDRINUSE` waits 250 ms and tries again; any other error ends the wait and the server reports it. No timeout is read as free (CR-14's connect timeout is removed). The bound is `portFreeMs` (owned by `starter-paths.mjs` `STARTER_LIMITS`), 30 s as today, and **300 s** on a WSL node (`AUTOBYTEUS_WSL_NETWORKING` set): Windows' `TIME_WAIT` is 120 s by default (P-36: 110 to 124 s; CR-18: 119-120 s) and at most 300 s (`TcpTimedWaitDelay`), and with the desktop's port check (DS-B2 step 0) only such transient entries reach this wait (CR-18). When the bound ends it logs `server-port-still-in-use` and starts the server, whose own failure shows the existing "isn't responding" with Restart. Docker nodes get the same, more exact check with their bound unchanged; a Mac or Linux embedded node runs no starter and is unaffected.

  **While the starter waits (CR-18):** the Windows app's own window shows `WindowsSetup.vue`, not `ServerLoading`'s notice. So `WindowsSetup.vue` adds one line under its progress line:
  - during `restart-wsl` (`windowsSetup.restartingWsl`), always: `windowsSetup.restartingWslNote` "This can take about two minutes." / "这可能需要大约两分钟。";
  - during any other start or restart, after the base's `startup-delayed` event: `windowsSetup.takingLonger` "Still starting. This can take a few minutes." / "仍在启动，可能需要几分钟。"
  Copy decided under DEC-009. Tests: the starter (a held port that frees within the bound, one that does not, a non-`EADDRINUSE` error, the WSL bound); the desktop (`closeAllConnections` before `--stop` and after the stop, on each path); `WindowsSetup.vue` (the two lines). API/E2E rechecks on the PC: the transition (its bind time and the note), its retry, a quick reopen, a reopen from clean, Restart Server after the switch, Restart AutoByteus with the VM held up, and a Windows program really holding the port (refused with its name).
- **Residual (mirrored):** the node can reach programs on the PC's `localhost` (mirrored mode connects both ways), as the Mac's embedded node can today.

## B.9 Ownership

| Owner (file) | Decides | Holds / writes | Starts | Does not own |
| --- | --- | --- | --- | --- |
| `WslHost` (`electron/windows/wslHost.ts`) | how `wsl.exe` is called: UTF-8, `-d AutoByteus`, `-u root` (the start script and its short calls), `--exec` with an argument array | nothing | held and short processes | what to run, when |
| `WindowsSetup` (`windowsSetup.ts`) | the first-start steps and C-W5 state, the drive rule (another drive first; C: only with 10 GB left; stop before C: < 5 GB), the UC-B8 outcomes | the `RunOnce` entry while a restart is pending | WSL enabling, download, import | the node's start and life |
| `WslArchive` (`wslArchive.ts`) | C-W1: the version, the parts' and whole SHA-256 | the downloads (deleted after import) | — | where they go (C-W4 from `WindowsSetup`) |
| `WindowsSharedFolders` (`windowsSharedFolders.ts`) | the Windows refusals; what the Linux may see (C-W2); the share arguments | C-W2; the mounts (through `autobyteus-wsl-start`) | — | names, computers' access (core `SharedFolders`); the order of DS-B3 (the store) |
| `windowsPaths` (`windowsPaths.ts`) | C-W3 | — | — | — |
| `autobyteus-wsl-start` + `supervisord-wsl.conf` (archive) | the Linux's start order as root: the credential's handoff, prepare, detach and mount, the two environments; stop; share/unshare | `/run` folders, mounts, `starter.pid` | supervisord → the desktop as `vncuser`; the starter as `vncuser` (exec) | what to mount (C-W2 via arguments); which package runs (the starter) |
| `WindowsServerManager` (modified) | the held node's start rule, stop, restart, DS-B4 | — | the node | setup; mounts |
| `NativeServerManager` (new base, Mac and Linux) | the bundle root, first-run data, validation | the native data folder | the native node | — |
| `windowsSharedFoldersStore` (renderer, new) | DS-B3's order and failure outcomes | — | — | the refusals (desktop), the list (core) |
| `windowNodeContextStore` (modified) | `sharesThisComputersFiles = isEmbeddedWindow && nodeSharesThisComputer` | — | — | the platform fact (the desktop's window context) |
| `useFirstStartEngineInstall` (renderer, new) | DS-B10 | — | the install request | the install (core) |
| `ComputersManager.vue` (modified) | shows the Your AutoByteus row when the window is the Windows app's own (`isEmbeddedWindow && !nodeSharesThisComputer`) | — | — | restart (the desktop) |
| core `SharedFolders` (unchanged) | the list, names, computers' access | its JSON | — | what the Linux can see on Windows |

**The two window facts (AR-001):**
- **"This window is its node's own"** stays `isEmbeddedWindow`. It is used by the owner credential, Agent Runtimes, Notifications, Updates, ServerMonitor, Restart, extensions' "this computer", the private network and the browser-tool UI.
- **"The node shares this computer's files and folders"** is new: `sharesThisComputersFiles`. The desktop is its one owner, per platform (`nodeSharesThisComputer` in the window context). It is `false` on Windows, so these consumers switch to it:

| Consumer | On Mac/Linux | On Windows (DEC-017) |
| --- | --- | --- |
| `fileExplorerContentActions.ts` l.48, `useEventMonitorFilePreview.ts` l.117 | local read | the `node-file` route / workspace-relative mapping (as other windows) |
| `ContextFilePathInputArea.vue` l.229/390, `useComposerFilePathDrop.ts` l.41/50, `UserMessage.vue` l.141 (with `contextAttachmentPresentation`) | native paths, previews by local path | upload of dropped files, previews through the node (as other windows). A drop **on the message text box** also uploads in the Windows app's own window (IR-005): `ChatMessageInput.vue` / `AgentUserInputTextArea.vue` emit the dropped files there, and their parents `ChatComposer.vue` / `AgentUserInputForm.vue` hand them to `ContextFilePathInputArea`'s existing upload, with its attachment and error handling; no file name is inserted. Other windows keep today's text-box drop (FU-792-09) |
| `pickFolderPath` (`useNativeFolderDialog.ts`) and its five callers | native path; `pickFolderPath` returns `{ path } \| { refused: 'NOT_SHARED', windowsPath } \| null`, and each caller (the four dialogs and `ChatWorkspaceMenu.vue` l.385) shows the refusal line instead of a silent cancel | the Windows picker, then `show-folder-dialog`'s mapping: a folder in AutoByteus-Shared or a shared folder gives its Linux path; another is refused with "AutoByteus can use a Windows folder only after you share it. Add it in Settings → Extensions → Computer Engine → Shared folders." (B.12). Typing a path stays |
| Shared folders' Open (`open-folder`) | the folder | `windowsPathOf(linuxPath)` opens it in Explorer; `null` → not offered |
| `ServerLoading.vue` Reset server data | offered | not offered; `reset-server-data` refuses `NOT_ON_WINDOWS` |
| agents' browser tools (`browserToolExecutionSucceededHandler.ts`, the bridge overrides) | the app's browser | not given to the node, as on a Docker node; agents browse in computers; sign-ins open in Your AutoByteus's own browser (DS-B11, DEC-018). The handler is unchanged: no tool runs, so it is never called |

**The Windows refusals** (`WindowsSharedFolders`) refuse:
- the user profile folder itself or a folder containing it, and a drive root;
- `C:\Windows`, `C:\Program Files*` and `C:\ProgramData`;
- `%APPDATA%` and `%LOCALAPPDATA%`;
- `.ssh`, `.aws`, `.docker`, `.kube`, `.gnupg`, `.config`, `.claude`, `.codex`, `.autobyteus*`, and what is inside or around them (808's credential list, as Windows names);
- `<drive>:\AutoByteus` (our own);
- a folder already shared, or one inside or around a shared one.

**Overlap check:**

| Pass | Item | Owners | Verdict | Reason / change |
| --- | --- | --- | --- | --- |
| 1 | "a folder is shared, with access" | C-W2 (`WindowsSharedFolders`), core list | Separate | different facts. C-W2 is what the Linux may see, the wall an agent must not move. Core's list is what computers get, and their names. A computer's access can never exceed the mount (`ro`) |
| 1 | the order of a shared-folder change | `windowsSharedFoldersStore` | One owner | the desktop does single steps; core does single steps |
| 1 | "the node is on this computer" | the desktop's window context | One owner | consumers read `sharesThisComputersFiles`, never the platform |
| 1 | the drive of the setup | WSL's record | One owner | read back, no copy (C-W4) |
| 1 | the node's version | the node (starter) | One owner | the desktop compares; it never stores it |
| 1 | refusal lists | 808 core (POSIX paths), desktop (Windows paths) | Separate | different path systems; core's still applies to `/mnt/…` after mounting |
| 1 | "WSL's networking mode" | running: `wslinfo` in the Linux (`autobyteus-wsl-start`); requested: the user's `.wslconfig` | Separate | different facts: what runs decides the bind host and the panels; what is requested only says a restart is needed. Neither is written by AutoByteus |
| 1 | "this node has a screen, and where" | core's node-desktop rule | One owner | true for a starter-run server, which this Linux is (DEC-018); where comes from `AUTOBYTEUS_NODE_DESKTOP_SOCKET` when set (DS-B11) |
| 2 | — | — | nothing new | — |

## B.10 Dependency Rules (AR-008)

Edges (→ means "imports or calls"):
- `electronApplication` (the composition) → `windows/windowsSetup`, `windows/windowsSharedFolders`, `windows/windowsIpc`, `server/serverManagerFactory`, `browser/browser-runtime`.
- `server/serverManagerFactory` → `server/windowsServerManager`, `server/macOSServerManager`, `server/linuxServerManager`.
- `server/windowsServerManager` → `server/baseServerManager`, `windows/wslHost`, `windows/windowsSharedFolders` (share arguments), `nodeAutoUpdate/nodeUpdateClient`.
- `server/macOSServerManager`, `server/linuxServerManager` → `server/nativeServerManager` → `server/baseServerManager`.
- `windows/windowsSetup` → `windows/wslHost`, `windows/wslArchive`.
- `windows/windowsSharedFolders` → `windows/wslHost`, `windows/windowsPaths`.
- `windows/windowsIpc` → `windows/windowsSetup`, `windows/windowsSharedFolders`, `windows/windowsPaths`.
- `preload.ts` → `ipcRenderer` only (the channels of C-W5).
- Renderer stores and components → `window.electronAPI` (the preload) and the node's API.

Forbidden:
- `electron/windows/*` importing `electron/server/*` (the `server → windows` direction alone);
- `WindowsSetup` starting or stopping the node;
- anything in the Linux (the node, the engine) reaching `WindowsSharedFolders` or C-W2;
- the renderer writing C-W2 except through C-W5;
- `WslHost` deciding policy;
- a consumer reading `process.platform` or the OS instead of `sharesThisComputersFiles`.

The repository's `pnpm check:module-cycles` stays at zero.

## B.11 Removal Plan (AR-011, AR-012)

**On Windows, the native start path is removed:**
- `WindowsServerManager.launchServerProcess`'s spawn of `dist/app.js` with `ELECTRON_RUN_AS_NODE`;
- `getServerRoot`;
- `requestGracefulStop` over IPC;
- `forceStop`'s `taskkill`.

All are replaced by DS-B2 and DS-B5.

**The bundle's readers (inventory, DEC-015):**

| Reader | Today | After |
| --- | --- | --- |
| `BaseServerManager.startAttempt` l.135-155: `getServerRoot`, `AppDataService.isFirstRun/initializeFirstRun(serverDir)`, `validateServerEnvironment(serverDir)` | every platform | moved into `NativeServerManager.prepareStart()` (Mac, Linux). `WindowsServerManager.prepareStart()` does nothing (DS-B2 has prepared the Linux). The Windows app therefore creates no `~/.autobyteus/server-data` |
| `WindowsServerManager.getServerRoot` | `resources/server` | removed |
| `build/scripts/build.ts` `extraResources` `resources/server` (l.247-249, 456) | all platforms | mac and linux only |
| `package.json` `build:electron:windows` → `pnpm prepare-server` | Windows build | dropped |
| `package.json` `prepare-server:windows` | Windows build host | removed |
| `scripts/prepare-server-dispatch.mjs` win32 branch (l.27-31) | runs `prepare-server.mjs` | prints "The Windows app carries no AutoByteus server (autobyteus-792); nothing to prepare." and exits 0 |
| `scripts/prepare-server.mjs`, `scripts/lib/npm-before.mjs`, `scripts/__tests__/npm-before.spec.ts` | Windows build only | removed |
| `.github/workflows/release-desktop.yml` Windows job (l.611-648) | builds with `build:electron:windows` | unchanged; it carries no server checks (round-1's citation of l.579-600 was the Linux ARM64 job, which keeps its checks) |
| `reset-server-data` → `resetAppDataDir` | deletes the native data folder | refuses on Windows (`NOT_ON_WINDOWS`) |
| the devkit's installed-app lookup | uses `resources/server` | below |

**The devkit (one rule, owner `autobyteus-installation.ts`):**
- On `win32`, an installed Windows app (the standard location `%LOCALAPPDATA%\Programs\AutoByteus`, or one named by `--autobyteus` or `AUTOBYTEUS_INSTALLATION`) refuses with the REQ-B11 text. The default lookup that finds nothing on `win32` gives the same text. The text: "AutoByteus for Windows has no engine for the devkit: on Windows, AutoByteus runs in its own Linux. Use an AutoByteus on macOS or Linux, or `--autobyteus <a built autobyteus-server-ts folder>`."
- On `win32`, `--autobyteus <a built autobyteus-server-ts folder>` works as today (`serverFolder`). A developer's own build is not the installed app that REQ-B11 refuses.
- On other platforms, today's messages are unchanged (l.69-73 "has no engine", l.205 "No AutoByteus installation found").
- It ships as the devkit's next breaking version. Its npm publication is a separate decision.

**DESIGN.md rule 9, third exception:** one sentence, that the Windows app carries no engine since autobyteus-792 (DEC-015), on the founder's word.

Nothing else becomes dead.

## B.12 UI (integrated design, with corrections under DEC-009's delegation)

1. **The first-start steps** (accepted at `fe1f899f`): Turn on WSL; "Download your AutoByteus" · "{done} of {total} GB"; "Set up on {drive}:" · "about 30 seconds"; "Start your AutoByteus".
2. **The Your AutoByteus row:** no "Edit folders" (accepted at `fe1f899f`). Its version, drive and disk used come from `your-autobyteus:get-info`.
3. **The engine card on Windows** ("How it works", "What it brought") describes the Linux engine inside Your AutoByteus (requested from Product 2026-12-13).
4. **New in SR-011 (DEC-017), sent to Product as a result correction:**
   - The folder picker's refusal on Windows (UC-B10): "AutoByteus can use a Windows folder only after you share it. Add it in Settings → Extensions → Computer Engine → Shared folders." with a link to that list.
   - The update state: "Updating AutoByteus to {v}…" on the later-opening screen.
   - Remove when the unmount fails: "Removed. Your AutoByteus can still see this folder until it restarts." (SR-014: it is Your AutoByteus that sees the folder, as in every other line about it.)
   - No Reset server data on Windows.
   - The Computers area's node-desktop tile on Windows is titled "Your AutoByteus" (DEC-018).
   - Phone access and pairing on Windows before the network setup: the three steps of DS-B12, with their warnings and Copy buttons (DEC-019).

5. **SR-014, from the Solution Designer's walk of Product's `windows-own-desktop-792` (sent to Product as a result correction with the DS-B12 card):**
   - **Which window:** the "Your AutoByteus" tile title, the sign-in line with "Open its screen", and the folder picker's refusal belong to the Windows app's own window only (`isEmbeddedWindow && !nodeSharesThisComputer`, the condition `ComputersManager.vue` already uses). A Windows app window connected to a Docker node or another node keeps today's tile title, today's sign-in line and today's picker. The reference keyed them on "the app runs on Windows".
   - **The failed update:** its own title, "The update didn't finish", not "AutoByteus isn't responding" (it is responding: the older version is there). Body and Continue as accepted.
   - **Paths on Windows:** the Windows path in full (`D:\Tax 2025`, `C:\Users\<name>\Documents\Contracts`), never `~` or `/mnt/...` (C-W3 converts). This settles Product's open F-5 for this ticket.

6. **SR-017, the setup's failure screens (UC-B8, REQ-B8, AC-B9), decided under DEC-009's delegation.** Product's spec left them for a later brief (`ui-ux-spec.md` l.82) that was never sent; the reference already has three (WSL refused, restart pending, no space). The rest use the same two patterns as those, with no new component:
   - **Before the steps (the PC cannot run it):** the "Not enough free space" block (title, line, one action). The setup does not proceed past a failed check: nothing is downloaded and nothing on the PC changes (DEC-021).

     | Code | Title (en / zh-CN) | Line (en / zh-CN) | Action |
     | --- | --- | --- | --- |
     | `VIRTUALIZATION_OFF` | Virtualization is turned off on this PC / 此电脑已关闭虚拟化 | AutoByteus runs in a small virtual machine, which needs virtualization. Turn it on in your PC's firmware (BIOS) settings, often called Intel VT-x, AMD-V or SVM, then check again. / AutoByteus 运行在一个小型虚拟机中，需要虚拟化。请在电脑的固件（BIOS）设置中开启它（通常叫 Intel VT-x、AMD-V 或 SVM），然后再次检查。 | Check again / 再次检查 |
     | `WINDOWS_TOO_OLD` | This version of Windows is too old / 此 Windows 版本太旧 | AutoByteus needs Windows 11. Update Windows, then check again. / AutoByteus 需要 Windows 11。请更新 Windows，然后再次检查。 | Check again |
     | `NOT_X64` | This PC isn't supported yet / 暂不支持此电脑 | AutoByteus for Windows needs a PC with an Intel or AMD processor. PCs with an Arm processor aren't supported yet. / Windows 版 AutoByteus 需要 Intel 或 AMD 处理器的电脑，暂不支持 Arm 处理器的电脑。 | none |
   - **Error information** (DEC-021): a failing step's "Copy details" carries Windows' or WSL's own error text, so the user learns why. One mapping is cheap and kept: when WSL's answer carries its "virtualization not enabled" error (`HCS_E_HYPERV_NOT_INSTALLED`, `0x80370102`), the failing step's line adds "Virtualization may be turned off in your PC's BIOS settings." / "电脑的 BIOS 设置中可能关闭了虚拟化。". WSL can answer with it at Set up (`wsl --import` starts WSL's VM) or at Start, so the line goes on whichever step's answer carries it. It is a fallback: the virtualization check before the steps normally stops the setup first. The two space numbers are two guards: the drive choice keeps 10 GB free on C: before setup; `C_BELOW_5_GB` stops setup when C: falls below 5 GB during it (C: filled from elsewhere).
   - **On a step's line (as "Windows didn't get your permission"):** the line in place of the step's progress, with Try again; failures with a technical cause add "Copy details" (the not-answering screen's link), never the raw text inline.

     | Code | Step | Line (en / zh-CN) | Actions |
     | --- | --- | --- | --- |
     | `WSL_PROMPT_REFUSED` | Turn on WSL | the accepted line, plus: "On a work PC, your IT department may need to turn on WSL." / "如果这是工作电脑，可能需要你的 IT 部门来开启 WSL。" | Try again |
     | `DOWNLOAD_FAILED` | Download | The download didn't finish. Check your internet connection; Try again continues where it stopped. / 下载没有完成。请检查网络连接；点“重试”会从中断处继续。 | Try again · Copy details |
     | `ARCHIVE_MISMATCH` | Download | The download was damaged. Try again downloads the damaged part again. / 下载的文件已损坏。点“重试”会重新下载损坏的部分。 | Try again · Copy details |
     | `IMPORT_FAILED` | Set up | Setting up on {drive}: didn't finish. Nothing was left half set up. / 在 {drive}: 盘上的设置没有完成，没有留下未完成的内容。 | Try again · Copy details |
     | `C_BELOW_5_GB` | Set up | Stopped so that C: keeps at least 5 GB free for Windows. Free up space on C:, then try again. / 已停止，以便 C: 盘为 Windows 保留至少 5 GB 空间。请清理 C: 盘后重试。 | Try again |
     | `START_FAILED` | Start | Your AutoByteus didn't start. / 你的 AutoByteus 没有启动。 | Try again · Copy details |
   - "Try again" is the existing `tryAgain` action, "Check again" `checkAgain`. The words follow the accepted ones: "Your AutoByteus", "Try again", "Check again", "Copy details".

Implementation follows the corrected spec.

## B.13 Verification Plan (maps to AC-B1…AC-B13)

- **Unit and component tests, with a scripted `wsl.exe`:**
  - the drive rule and the Windows refusals;
  - C-W3, including `linuxPathFor`;
  - C-W1 parsing (parts, the version, a wrong SHA-256, resume);
  - the setup's step machine (resume after a restart) and C-W2 reads (missing or unreadable);
  - the UC-B8 outcomes;
  - DS-B3's order and every failure outcome, including a busy unmount (IR4-F2): for Add, each access change and Remove, a refused `record`, a refused core call, and the app ending at **each** step boundary, with the invariant checked after each: C-W2 is never wider than core's list in folders or access, and the next start's share arguments come from C-W2 only; the load check sets core to read where C-W2 is read-only, and never widens;
  - the start script (IR4-F2), in a scratch root with scripted `mount`: an earlier session's mounts detached before mounting, empty mount points removed, a failed share leaves no folder at its Linux path (and core's `presentPath` then reads it as missing);
  - the start script's limits (AR-019): with mounts and empty folders under a scripted `/mnt/wsl` and `/mnt/wslg`, a start and a `--stop` leave them all in place; `/mnt/[a-z]` set to root 0755; with a link planted at `/run/autobyteus/starter.pid` and at `/run/autobyteus-root/starter.pid`'s place before a same-session restart, root writes no file through it; `--stop` with a pid file naming a non-starter process signals nothing but supervisord;
  - the launch credential (IR4-F1), with a harmless sentinel: written to the held process's stdin and never in WSLENV, arguments or the log; the start script exits 3 without it; **negative** checks that the environments of supervisord, every desktop program, a program started from the desktop, the starter's `tar` and self-check, and a program the server starts lack it; **positive** checks that an owner request succeeds after a start, after an in-place switch and after a rollback (the starter has no crash restart: a server exit ends the starter; AR-020) (the starter hands it to each server); a starter without the flag (a Docker node) is unchanged;
  - the release a server runs (IR4-F3): `server-supervisor` sets `AUTOBYTEUS_RELEASE_VERSION` to the started package's version at first start, after a switch and after a rollback; `computerNodeImage` with no override gives `autobyteus/autobyteus-server:<that version>`, and `plainComputerImage` still resolves (both image kinds; this needs no engine, so it is checked before 800);
  - recognizing a Docker node (IR4-F4): with `this-computer:addresses` and a `nat` embedded report, a Docker node at the PC's LAN address, at its Tailscale address and at loopback is `local_container` and gets the setup card; a Docker node at another computer's address stays `remote`; on Mac and Linux the addresses still come from the embedded report;
  - DS-B5 (a clean exit, a timeout then terminate, the start rule);
  - DS-B10 (available, not available, failure), and the no-entry catalog (CR-10);
  - the start script's arguments and the WSLENV list (no bridge variables on Windows); the start script's mode choice from a scripted `wslinfo` (`mirrored`, `nat`, no answer);
  - DS-B12's panel rules: readiness and Allow for `mirrored`, the setup card for `nat` (own node and a `local_container` node), the restart line, `restartWsl`'s order and failures;
  - core: the node-desktop rule with and without `AUTOBYTEUS_NODE_DESKTOP_SOCKET`, and `DesktopStream` over a Unix socket;
  - each consumer of `sharesThisComputersFiles` on both values;
  - the devkit rule on `win32` and `darwin`.
- **The archive check** (`check-archive.sh`) in the `build_only` release run: the parts' sizes recorded; `/.dockerenv` absent; `runsInContainer()` false; the engine offered for `linux-x64`.
- **The real PC** (the founder's, DEC-003 rules; a test-owned install of a build of this branch):
  - AC-B1: unelevated first start on D:, with times and sizes;
  - AC-B3: isolation as P-22, and a shared folder seen read-only and read, write;
  - AC-B5: later opening and Restart. A real update: from the archive of this branch's `build_only` run to the next published server package when one exists. Otherwise, at the latest, the delivery engineer runs it with this ticket's beta (DEC-016);
  - AC-B6: held 10 min idle, then a quit with a clean stop (exit 0);
  - AC-B7: his distributions untouched;
  - AC-B8: Shared folders;
  - AC-B10: uninstall;
  - AC-B15: phones and pairing with mirrored networking off, saved-but-not-restarted (the card's restart line), and on (DS-B12); the device's real address in the node's log; a Docker node on the PC (the same card in NAT, real addresses in mirrored); Tailscale on the PC and mDNS through mirrored mode; Docker Desktop and his Ubuntu start in mirrored mode; the setting removed afterwards;
  - AC-B13: a file opened from the Files panel, a dropped file, and a workspace folder picked from a shared folder;
  - AC-B14: Your AutoByteus's screen in the Computers area; a runtime sign-in page opened there and finished by control; agents have no browser tools listed; `vncuser` cannot sudo or mount; the Linux's TCP listeners are only the server's port (`ss -ltn`), and Windows `localhost:5900` gives nothing; the memory used with the desktop, recorded.
- **AC-B2 (WSL off):** not possible on his PC. An evidence decision is taken at that point.
- **Computers (UC-B6):** when 800's `linux-x64` build is delivered, one computer in a VM inside AutoByteus's Linux, with a shared folder.
- **Release:** a `build_only` run, then the beta release (DEC-016) under `RELEASE.md`.

## B.14 Design Walk (Principle 19)

- **UC-B1:** DS-B1 (DS-B8) → DS-B2 → DS-B10. Every step has its owner (B.9).
  - A failed download or import leaves no distribution and shows Try again.
  - WSL off → the prompt and a restart → `RunOnce` → resume at download.
  - The window opens at the Computer Engine card, which installs the engine, or shows "not available" until 800 publishes.
- **UC-B2:** the drive rule in `WindowsSetup`. C: is never left below 5 GB free (checked again before the import).
- **UC-B3:**
  - DS-B2. An old node still running → DS-B5 first.
  - App updated → DS-B4. "Update automatically" is never set on the embedded entry (`types/node.ts`), so it is not reused.
  - The node not answering → "AutoByteus isn't responding" → Restart (DS-B5).
- **UC-B4:** the node runs as the ordinary user, and mounts come only from C-W2 (DS-B2, DS-B3); P-22.
- **UC-B5:** the 808 card on a Linux node, the row, Restart (DS-B5) and Shared folders (DS-B3).
- **UC-B6:** core's path is unchanged; the Linux engine (800) runs in the node; KVM works in WSL (P-16); the `kvm` group comes from C-W1; no `/.dockerenv` (P-25, the check).
- **UC-B7:** DS-B7.
- **UC-B8:** the check step of DS-B8 and C-W5 failure codes:
  - Windows 10 → "needs Windows 11"; ARM → not supported yet; virtualization off (DEC-021: simple checks);
  - a managed PC: the prompt refused → Try again with the reason.
- **UC-B9:** the Mac and Linux files are only moved into `NativeServerManager`; their bundle and the devkit's Mac/Linux messages are unchanged.
- **UC-B10:** B.9's consumer table.
- **UC-B11:** DS-B2 (supervisord runs the image's desktop), DS-B11; the wall as in DS-B2.
- **UC-B12:** DS-B12: NAT → the steps; mirrored → today's Phone access and pairing on the PC's real addresses (P-30).
- **REQ-B6:** DS-B5 on quit; the Linux stops 15 s after; kept computers come back stopped.
- **REQ-B11:** B.11's reader inventory and the devkit rule.
- **Open:**
  - the archive's measured parts and unpacked size (the `build_only` run);
  - the real update (AC-B5).

## B.15 ARCH-REV-001 Resolution

| Finding | Resolution |
| --- | --- |
| AR-001 | UC-B10 and REQ-B12 added. The new fact `sharesThisComputersFiles` has one owner (B.9), and each consumer is decided (B.9 table, DEC-017). Agents' browser tools: as on a Docker node, they browse in computers, and the node has its own desktop for sign-ins (DEC-018, the founder). Reset is not offered on Windows. The decisions keep Mac-level behavior or use the existing behavior of other windows. Visible texts go to Product (B.12). The founder is informed (DEC-009 delegation) |
| AR-002 | DS-B10: owner, call, place (the card at first load) and outcomes. REQ-B1 unchanged |
| AR-003 | DS-B5: SIGTERM to supervisord through `wsl.exe` (P-27, P-28), exit 0 within 150 s, then `wsl --terminate`; the start rule; Restart = stop + DS-B2; the IPC stop removed |
| AR-004 | `autobyteus-wsl-start` prepares at each start (DS-B2), shown by P-26; a real update in AC-B5 |
| AR-005 | C-W5 with fields, writers, readers and examples; preload, `electronApplication` and the components in B.5 |
| AR-006 | C-W1 in parts ≤ 1.9 GB; the description's asset name and URL |
| AR-007 | C-W1: `.dockerenv` removed at export (P-25), the environment set or deliberately dropped, `check-archive.sh` |
| AR-008 | `electron/windows/` imports nothing from `electron/server/`; the composition drives setup → prepare → start; all edges in B.10 |
| AR-009 | DS-B3: one owner (`windowsSharedFoldersStore`), orders that narrow the wall first, each failure's outcome, a lazy unmount, argument arrays |
| AR-010 | the stale texts fixed (requirements meta, REQ-B2, UC-B5, UC-B8, Recommendation, DEC-011, the DEC-015 row; the notes' design consequences; this head; B.5) |
| AR-011 | `NativeServerManager.prepareStart()`; no native data on Windows; the dispatch's win32 branch; `npm-before` removed; the workflow citation corrected; the inventory in B.11 |
| AR-012 | one devkit rule (B.11) |
| AR-013 (ARCH-REV-002) | DEC-019 (the founder): configuration, not code. DS-B12: the desktop reads the user's `.wslconfig`; mirrored → the node listens on the PC's network with today's rules (P-30); NAT → `localhost` only, no false addresses, and the panel shows the steps |
| AR-014 (ARCH-REV-002) | DS-B2 uses `/usr/local/bin/supervisord`; B.5 names `stores/sharedFoldersStore.ts` and its branch to `windowsSharedFoldersStore`. The reviewer's notes 1–4 are in DS-B2, DS-B5, C-W1 and B.9 |
| AR-015 (ARCH-REV-003) | the running mode from `wslinfo --networking-mode` inside the Linux (P-31) decides the bind host and the report; `.wslconfig` only drives the "restart needed" line (DS-B2, DS-B12, B.13, AC-B15) |
| AR-016 (ARCH-REV-003) | `NodeNetwork.wslNetworking`; readiness and Allow for `mirrored` in `phoneConnectionWays.ts`; `your-autobyteus:restart-wsl` with DS-B5 → `wsl --shutdown` → DS-B2; the readers and components named (B.5, DS-B12) |
| AR-017 (ARCH-REV-003) | DEC-020: Docker nodes on the PC use the same setup card; one setup serves every node (DS-B12, AC-B15) |
| IR4-F1 (IR-004) | The credential goes on the held process's stdin (P-32), never WSLENV; the script never exports it to supervisord, which runs the desktop only; the script becomes the starter, which takes it out of its environment and hands it to each server it starts only (DS-B2, C-W1, DS-B5, B.13). Residual same-user reads are FU-792-07 |
| IR4-F2 (IR-004) | DS-B3: C-W2 narrows first and widens last, so it is never wider than core's list; failures and interruptions at each step; the load check corrects core's access; the start detaches an earlier session's mounts and leaves no folder for a failed share (DS-B2, C-W5 `list`, B.13) |
| IR4-F3 (IR-004) | The starter sets `AUTOBYTEUS_RELEASE_VERSION` from the package it runs, right at first start, after a switch, a rollback and Continue after a failed update (DS-B2, DS-B4, B.5, B.13) |
| IR4-F4 (IR-004) | On Windows, this computer's addresses for `recognizeNodeKind` come from the desktop (`this-computer:addresses`), not from Your AutoByteus's report (DS-B12, C-W5, B.13) |
| AR-019 (ARCH-REV-005) | The detach step acts only on `/mnt/[a-z]` and the AutoByteus-Shared mount point, with `find -xdev`; `/mnt/wsl` and `/mnt/wslg` untouched (P-33); `/mnt/[a-z]` root 0755. `starter.pid` in root's `/run/autobyteus-root` (0700), written without following links; `--stop` checks the pid is the starter (DS-B2, DS-B5, B.13) |
| AR-020 (ARCH-REV-005) | The flag in `starter.mjs`, through a small entry that deletes the variable, then imports the starter dynamically; the positive check covers first start, switch and rollback (DS-B2, B.13) |
| CR-9 (CRR-005) | `desktop-wsl.conf` from an allowlist of `base.conf`'s programs, without `chrome`, `socat` and `websockify` (P-34); the sign-in browser starts on demand without a debugging port; `check-archive.sh` checks the program set and the listeners; the wall's listener rule restated with the server's own loopback listeners and WSL's DNS listener (C-W1, DS-B2 wall, AC-B14) |
| CR-10 (CRR-005) | The Windows own window always has the Computer Engine card, from a local fallback when the catalog has no entry, with Your AutoByteus's row and Shared folders whatever the engine's state (DS-B10) |
| CR-12 (CRR-009) | DS-B5 step 1 ends the remaining `vncuser` processes by uid after supervisord, and `--start` does the same; the Quit text corrected (P-23's premise, P-35). Implementation Local Fix |
| CR-13 (CRR-009) | AutoByteus-Shared's mount point made only by the start script, with the name made right without following it (DS-B2); core's `sharedRoot.missing` and no folder made on a WSL node; the row's not-shared state and Restart as recovery (DS-B3a) |
| CR-14 (CRR-009) | Implementation Local Fix in the starter (`portInUse` connect timeout); no design change |
| CR-15 (CRR-011) | The node's port across a stop: the desktop closes its own connections before and after DS-B5; the starter's "port free" is a bind probe of the server's host and port, 150 s on a WSL node (DS-B12, P-36); CR-14's timeout meaning removed |
| CR-16 (CRR-011) | DS-B5 runs for a launched hold whose stop was not requested, even after the held process exited. Implementation Local Fix |
| CR-17 (CRR-013) | DS-B2 step 0: on Windows, "port busy" is a non-WSL Windows program listening on the port (`netstat` + `tasklist`), replacing the base's exclusive-bind preflight for a WSL node |
| CR-18 (CRR-013) | DS-B12: the window's WebSockets are closed by the node, so the switch's `TIME_WAIT` wait is accepted (once per PC); WSL bound 300 s; `WindowsSetup.vue` shows a note during `restart-wsl` and after `startup-delayed` |
