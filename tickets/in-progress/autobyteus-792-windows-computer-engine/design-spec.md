# Design Spec — autobyteus-792

Part A (the engine's setup record fix, ex-autobyteus-819; delivered) and Part A2 (delivered) first; Part B (Windows) from B.1 on.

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

# Part B: AutoByteus for Windows users (SR-008 requirements; design round 1)

## B.1 Solution And Approval Basis

- Requirements: Part B of `requirements-doc.md` at SR-008. UC-B1…UC-B9, REQ-B1…REQ-B10 and AC-B1…AC-B11 were approved by the founder: SR-005 "okayyy continue with your work solution"; SR-006/SR-008 Windows 11 only; SR-008 shape B (DEC-014).
- UI: the Product design `windows-first-run-792`, integrated at design `personal` `4c1c4174` and approved under DEC-009. B.12 lists the two copy and row corrections shape B needs. I decide them myself under the founder's delegation, and they go to Product as a result correction.
- Design approval: an architecture review Pass counts as the founder's design approval (global rule `founder-rule-architecture-pass-is-design-approval.md`). No build before it.
- Evidence: `investigation-notes.md`:
  - "The founder's Windows PC";
  - "The real WSL test" (W-01…W-17);
  - "Design investigation, round 1" (P-12…P-16);
  - "round 2" (P-17…P-24).
- Authorities read (2026-12-13, this conversation): `.claude/skills/solution-designer/references/design-principles.md` (whole); the project's `DESIGN.md` (rule 9 and its exceptions, rule 12, rule 13); `autobyteus-server-ts/docs/modules/extensions.md` (contract parts 4, the role, Computer Engine); `computers.md` (Shared folders, Kept computers, The Computer Engine); `docs/design/node_access_model.md` NA-3, NA-5; the desktop's `electron/server/*` and `types/node.ts`; the image's `docker/Dockerfile.monorepo`, `entrypoint.sh`, `supervisor-autobyteus-server.conf`, `starter/starter.mjs` (env); Microsoft's WSL settings page (`nestedVirtualization`, `instanceIdleTimeout`, `swapFile`).

## B.2 Current-State Read

- **The desktop on Windows** starts its own node natively: `ServerManagerFactory` (`electron/server/serverManagerFactory.ts` l. 15-30) → `WindowsServerManager.launchServerProcess` (`windowsServerManager.ts` l. 27-60). That runs `process.execPath dist/app.js --port --data-dir ~/.autobyteus/server-data` from `resources/server`, with `ELECTRON_RUN_AS_NODE=1` and `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1` (`serverRuntimeEnv.ts` l. 102-116). The window is bound to the entry `embedded-local` (`types/node.ts`), and the node trusts the desktop by a launch credential handed over at each start (NA-5).
- **The node image** (`Dockerfile.monorepo` l. 74-155): the `chrome-vnc` base, the starter at `/opt/autobyteus/starter`, the built-in server package at `/opt/autobyteus/server-package`, and `system-level`. supervisord runs `node starter.mjs` as **root** (`supervisor-autobyteus-server.conf`), and `entrypoint.sh` writes `<data>/.env` first. The starter reads `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_SERVER_PORT`, `AUTOBYTEUS_BIND_HOST` and `AUTOBYTEUS_SERVER_PACKAGE_SOURCE` (`starter.mjs` l. 129-133), and installs newer signed server packages in place (DESIGN rule 9's node-update contracts C1–C4).
- **Computers** need a node that is not in a container (`extension-availability.ts`, 770 C-1). Each kind of computer is a container in the engine's machine (`computer-docker.ts`). A Linux node gets them from the Linux build of the Computer Engine (autobyteus-800, QEMU/KVM, not delivered yet).
- **Shared folders** (808): `SharedFolders` owns the list in `<data>/computer-lists/shared-folders.json`. A Linux folder may be "Read, write" in the home folder or under `/media/*` and `/mnt/*` (`canBeWritable`). AutoByteus-Shared is `~/AutoByteus-Shared`, made when missing (`computer-folders.ts` `sharedRootPath`).
- **Shown on the PC:**
  - P-18…P-22: the published image, exported, imports as a WSL Linux on D:. Its starter runs the node as an ordinary user, Windows reaches it on `localhost`, and that user cannot mount a drive, start a Windows program or use sudo.
  - P-23: WSL stops the Linux about 15 s after its last `wsl.exe` session ends.
  - P-15/P-16: KVM works inside it.
  - W-07/W-08: drvfs mounts made by root are what the Linux sees of Windows.

## B.3 Task Size And Architectural Risk

- `task_size`: **Large**. It spans the desktop's Windows start path (new owners), a new first-start sequence, the Windows-side shared-folder authority, the web's Computer Engine row, the release pipeline (a new published archive) and the installer.
- `architectural_risk`: **High**. It has a new security boundary (DEC-011), a new published release artifact and the desktop's node lifecycle on Windows, and it depends on autobyteus-800's Linux engine for computers.
- Route: architecture review first (handoff rules: Large/High).
- Escalation trigger: a need to change the extension contract, core's computer path or the node-update contracts C1–C4. Shape B is chosen so that none of them changes; if one must, stop and return it as Design Impact.

## B.4 Intended Change (summary)

On Windows 11 x64, the desktop app stops starting AutoByteus natively. Instead it keeps AutoByteus's own WSL Linux, made from the release's node image and imported on the drive the user chose, and runs the node's starter in it as the ordinary user `autobyteus`, through one `wsl.exe` process it holds. The window stays bound to `embedded-local`, whose address becomes `http://localhost:<port>` in that Linux.

The Windows folders the user shares are mounted into that Linux by root, from the Windows side, only from the desktop's own record. Agents and the node cannot change that record. Computers come from the Linux Computer Engine (`linux-x64`) installed in that node, as on any Linux node. Its QEMU runs under KVM inside WSL.

Nothing changes on the Mac or Linux, in the extension contract, in core's computer path or in the node-update contracts.

## B.5 Change Scope

- **Modify:**
  - `autobyteus-web/electron/server/windowsServerManager.ts`: it launches through `WslHost`;
  - the Windows packaging: `autobyteus-web/package.json` (`build:electron:windows`), `build/scripts/build.ts` (`extraResources`), `.github/workflows/release-desktop.yml` (the Windows job), `autobyteus-web/scripts/prepare-server.mjs` (removed when unused);
  - `autobyteus-application-devkit/src/engine/autobyteus-installation.ts` and its tests; `DESIGN.md` rule 9's third exception (one sentence);
  - `serverManagerFactory.ts`: no change in shape;
  - the desktop's start sequence (`electron/main.ts` area): Windows runs `WindowsSetup` before the server manager when AutoByteus's Linux is not set up;
  - the web's `ComputersManager.vue`: Your AutoByteus row, Windows only;
  - the Shared folders "Add folder" / access / remove actions on Windows (`components/settings/sharedFolders/*`): call the desktop first;
  - the installer (electron-builder NSIS settings, `autobyteus-web` build config);
  - the release workflow and `RELEASE.md` (the WSL archive).
- **Add:**
  - `autobyteus-web/electron/server/wsl/` with `wslHost.ts`, `windowsSetup.ts`, `windowsSharedFolders.ts`, `wslArchive.ts`, `windowsPaths.ts`, and tests;
  - `autobyteus-server-ts/docker/wsl/` (the archive's WSL layer: `wsl.conf`, the user, `kvm` group, QEMU packages, `start-node.sh`);
  - a release step `scripts/release/build-wsl-archive.*`.
- **Left alone:**
  - core's `computers/*` and `extensions/*`;
  - the Computer Engine package (the Linux team owns its `linux-x64` build, autobyteus-800);
  - the node-update contracts;
  - `computer-folders.ts` (no edit; the Linux team's DEC-008 is untouched);
  - the Mac and Linux desktop managers;
  - (changed at SR-010, DEC-015) the `resources/server` bundle is **removed from the Windows app** (see B.11).
- **Follow-ups:**
  - FU-792-01: replacing AutoByteus's Linux base while keeping its data (when the image's system level moves);
  - FU-792-02: an import of native-Windows 1.5.8 data, if users ask (DEC-013);
  - FU-792-03: Lima's 9p over drvfs performance, to measure when 800 lands.

## B.6 Data Contracts (DESIGN rule 13)

No core record and no extension contract changes. Four Windows-side contracts are new.

**C-W1: the WSL archive description**, a release asset of each release, next to the installers:

```json
{ "version": "1.6.0", "file": "autobyteus-wsl-1.6.0-x64.tar.gz", "sha256": "<64 hex>", "bytes": 2456789012, "unpackedBytes": 5904000000 }
```

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `version` | the node version inside; equals the app's | release step | `WslArchive`: refuses a mismatch with the app's version (one release, rule 9) |
| `file` | the archive's asset name | release step | `WslArchive` (download URL = the release's asset base + `file`) |
| `sha256` | SHA-256 of the archive | release step | `WslArchive`: checked before import |
| `bytes` | download size | release step | the setup's progress and the space check |
| `unpackedBytes` | the imported disk's size, measured at build | release step | the space check (REQ-B5: the drive needs `unpackedBytes` + 10 % + the download) |

The trust is GitHub's HTTPS release assets, the same as electron-updater's `latest.yml`. The archive is the image exported (`docker export`) plus the WSL layer (`docker/wsl/`). That layer adds:
- the user `autobyteus` (uid 1001), in group `kvm`;
- `/etc/wsl.conf`: automount, fstab and interop off, `default=autobyteus`, no systemd;
- QEMU and its firmware for the Linux engine (800's prerequisites, so the user is never asked to install them);
- `/usr/local/bin/autobyteus-wsl-start`: writes `.env` when missing, as `entrypoint.sh` does, then `exec node /opt/autobyteus/starter/starter.mjs`.

**C-W2: the desktop's Windows shared folders**, `<userData>/windows-shared-folders.json` (Windows side, outside the Linux):

```json
{ "folders": [{ "windowsPath": "D:\\Tax 2025", "writable": false }] }
```

- This is the **only** source of what the Linux may see of Windows (REQ-B3, DEC-011).
- Written by `WindowsSharedFolders`, only on an action from the window: Add folder (with the system picker), a change of access, Remove. Read by `WindowsSharedFolders.mountAll` at each Linux start.
- AutoByteus-Shared is not in it: it is always mounted read, write.
- A missing file means no added folders. An unreadable one mounts nothing added, logs it and is not rewritten until the user changes the list (as 808's list).

**C-W3: where a Windows folder appears in the Linux**, one function (`windowsPaths.linuxPathOf`):
- `D:\Tax 2025` → `/mnt/d/Tax 2025`: the drive letter in lower case, then the path with `/`;
- AutoByteus-Shared (`%USERPROFILE%\AutoByteus-Shared`) → `/home/autobyteus/AutoByteus-Shared`, which is core's `sharedRootPath(home)`.

The reverse (`windowsPathOf`) is for display and Open (F-5). `/mnt/<drive>/…` is WSL's own convention, and it is already a place where core's Linux rules allow "Read, write" (`canBeWritable`), so core needs no change.

**C-W4: the setup's place**:
- the Linux is the WSL distribution **`AutoByteus`**, imported at `<drive>:\AutoByteus\Linux`;
- downloads go to `<drive>:\AutoByteus\downloads` and are deleted after import;
- the drive is read back from WSL's own record (`HKCU\…\Lxss\{guid}\BasePath`) for the row's "on D:". No copy of it is kept.

**Validation** (walks; the prototype is P-17…P-24):

| UC | Step | Reads | Writes | Served |
| --- | --- | --- | --- | --- |
| UC-B1 | space check | C-W1 `bytes`, `unpackedBytes`; free space per drive | — | Yes |
| UC-B1 | download, check, import | C-W1 | `<drive>:\AutoByteus\Linux` (C-W4) | Yes (P-18: 27 s import) |
| UC-B1 | first start | C-W2 (empty), AutoByteus-Shared | mounts | Yes (W-07) |
| UC-B3 | later opening | WSL's record (installed?) | — | Yes |
| UC-B3 | app updated | node version vs app version | node-update (C1) | Yes (existing path) |
| UC-B4/B5 | Add folder | picker result | C-W2, mount, core's list (`/mnt/d/…`) | Yes |
| UC-B4/B5 | an agent adds a folder through the node | core's list | — (no mount) | Yes: the folder shows missing; the wall holds |
| UC-B7 | uninstall Remove | WSL's record | unregister, delete the folder | Yes |

## B.7 Persisted Data Decision

- Mac and Linux: `Not Affected`.
- Windows, the native node's data (`~/.autobyteus/server-data` of 1.5.8 and before): `Not Affected`. It is left untouched and not read (DEC-013).
- New: C-W2, with no earlier shape. No migration.
- The Linux's own data (the node's `/home/autobyteus/data`) is the node's, read as any Docker node's (Data Migration Guideline unchanged).

## B.8 Spines

| ID | Scope | UC | Start → End | Governing owner |
| --- | --- | --- | --- | --- |
| DS-B1 | Primary | UC-B1, UC-B2, UC-B8 | App opens, Linux not set up → window on Settings → Extensions → Computer Engine | `WindowsSetup` |
| DS-B2 | Primary | UC-B3 | App opens, Linux set up → window shows Your AutoByteus | `WindowsServerManager` |
| DS-B3 | Primary | UC-B4, UC-B5 | Add folder / access / Remove in the window → mounted and listed | `WindowsSharedFolders` (mount), `SharedFolders` (list) |
| DS-B4 | Primary | UC-B3 | App updated → node at the app's version | `WindowsServerManager`, using the desktop's node-update client (`electron/nodeAutoUpdate/nodeUpdateClient.ts`, autobyteus-356) over C1 |
| DS-B5 | Primary | UC-B5 | Your AutoByteus ⋯ → Restart → reconnected | `WindowsServerManager` |
| DS-B6 | Passing through | UC-B6 | Agent `create_computer` → computer runs | core `ComputerManager` + Linux engine (unchanged) |
| DS-B7 | Primary | UC-B7 | Uninstall → Remove or Keep | installer script |
| DS-B8 | Bounded local | DS-B1 | `WindowsSetup`'s step machine: `check → drive → wsl → download → import → mount → start → ready`, each step resumable after a restart | `WindowsSetup` |
| DS-B9 | Bounded local | DS-B2, DS-B5 | the held `wsl.exe` process: start, ready on `/rest/health`, exit → stopped (the Linux idles out 15 s later) | `WslHost` |

**DS-B1:**
- App start (`main.ts`) → `WindowsSetup.run` (DS-B8).
- check: Windows 11 build ≥ 22000 and x64; virtualization (`HypervisorPresent` or the firmware flag), else the UC-B8 screen.
- drive: the space rule, C-W1.
- wsl: `wsl --status`. When off, `wsl --install --no-distribution` elevated (Windows' prompt), plus a `RunOnce` entry so the app opens after sign-in.
- `WslArchive.fetch`: description, download, SHA-256.
- `WslHost.import`.
- `WindowsSharedFolders.mountAll`.
- `WindowsServerManager.start`.
- The window opens at the Computer Engine card.

**DS-B2:** App start → `WindowsSetup.isSetUp` (the `AutoByteus` distribution exists) → `WindowsSharedFolders.mountAll` → `WindowsServerManager.start`. That holds `wsl.exe -d AutoByteus -u autobyteus -- autobyteus-wsl-start` with the port, bind `127.0.0.1` and the launch credential passed through `WSLENV`, then waits for `http://localhost:<port>/rest/health`. Then the window loads. The environment the node needs from the desktop (`AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL` fresh at each start, `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1`, `AUTOBYTEUS_SERVER_HOST`, the port and bind settings) is passed through `WSLENV` by name, never on the command line. The starter gives its own environment to the server (`server-supervisor.mjs` l. 56: `{ ...process.env, AUTOBYTEUS_STARTER_SOCKET }`), so the launch credential reaches the node as it does today (`baseServerManager.ts` l. 27, 342; NA-5). `ELECTRON_RUN_AS_NODE` is not passed.

**DS-B3 (Add folder, Windows):**
- Renderer "Add folder" → desktop IPC `windowsSharedFolders.add`.
- The system picker, then the Windows refusals (B.9) checked.
- `WslHost.asRoot`: `mkdir -p` and `mount -t drvfs '<win>' '/mnt/d/…' -o <ro|rw>,uid=1001,gid=1001`.
- C-W2 written; the IPC answers the Linux path.
- The renderer calls core's existing add (`/mnt/d/…`, access).

Access change: remount, then core's access change. Remove: core's remove, then unmount and C-W2. A failed core step after the mount unmounts again and leaves C-W2 unchanged, so the mount set never holds a folder the user did not finish adding.

**DS-B4:** the window waits on the later-opening screen (UIS-W4) while `WindowsServerManager` runs C1's update to the app's version; a failure shows "AutoByteus isn't responding" with its details, and the older node keeps running.

**DS-B5:** ⋯ → Restart → `WindowsServerManager.restart`: the held process ends, the node stops, and it starts again as in DS-B2, with the reconnecting overlay (808 TR-011). Computers are the node's own and stop and start with it as on Linux (808 UC-017).

**DS-B7:** NSIS uninstall asks Remove or Keep. Remove runs `wsl --unregister AutoByteus` and deletes `<drive>:\AutoByteus` (the drive is read from WSL's record before unregistering) and C-W2.

## B.9 Ownership

| Owner (file) | Decides | Holds / writes | Starts | Does not own |
| --- | --- | --- | --- | --- |
| `WslHost` (`electron/server/wsl/wslHost.ts`, new) | how `wsl.exe` is called (UTF-8 output, `-d AutoByteus`, `-u root`/`autobyteus`) | nothing | the held node process, short root commands | what to mount, when to set up |
| `WindowsSetup` (`windowsSetup.ts`, new) | the first-start steps, the drive rule (another drive first; C: only with 10 GB left; stop before C: < 5 GB), the UC-B8 screens | the `RunOnce` entry while a restart is pending | WSL enabling, download | the node's life after setup |
| `WslArchive` (`wslArchive.ts`, new) | the archive is the app's version and its SHA-256 matches | the download (deleted after import) | — | where it goes (C-W4 from `WindowsSetup`) |
| `WindowsSharedFolders` (`windowsSharedFolders.ts`, new) | the Windows refusals; what the Linux may see (C-W2) | C-W2; the mounts | — | names, which computers get a folder (core `SharedFolders`) |
| `windowsPaths` (`windowsPaths.ts`, new) | C-W3 mapping | — | — | — |
| `WindowsServerManager` (modified) | Now: native spawn. After: the held `wsl.exe` node, health on `localhost` | — | the node | setup |
| core `SharedFolders` (unchanged) | the list, names, computers' access | its JSON | — | what the Linux can see on Windows |
| web `ComputersManager.vue` (modified) | shows the Your AutoByteus row when the window's node is the Windows app's own | — | — | restart (the desktop) |

The Windows refusals (`WindowsSharedFolders`) refuse:
- the user profile folder itself or a folder containing it, and `C:\`;
- `C:\Windows`, `C:\Program Files*`, `C:\ProgramData`;
- `%APPDATA%` and `%LOCALAPPDATA%`;
- `.ssh`, `.aws`, `.docker`, `.kube`, `.gnupg`, `.config`, `.claude`, `.codex`, `.autobyteus*` and what is in or around them (808's credential list, as Windows names);
- `<drive>:\AutoByteus` (our own);
- a folder already shared, or one inside or around a shared one.

Each refusal gives its reason text, as 808 does.

**Overlap check:**

| Pass | Item | Owners | Verdict | Reason / change |
| --- | --- | --- | --- | --- |
| 1 | "a folder is shared, with access" | C-W2 (`WindowsSharedFolders`), core list | Separate | Different facts. C-W2 is what the Linux may see, the wall an agent must not move (DEC-011); core's list is what computers get, and their names. A requirement change to computers' access (808 REQ-014) touches only core; a change to the Windows refusals touches only the desktop. The access a computer gets can never exceed the mount (`ro`) |
| 1 | the drive of the setup | WSL's record | One owner | read back, no copy (C-W4) |
| 1 | the node's version | the node (starter) | One owner | the desktop compares; it never stores it |
| 1 | refusal lists | 808 core (POSIX paths), desktop (Windows paths) | Separate | different path systems and subjects; core's still applies to `/mnt/…` paths after mounting |
| 2 | — | — | nothing new | — |

## B.10 Dependency Rules

- `WindowsSetup` → `WslHost`, `WslArchive`, `WindowsSharedFolders`, `WindowsServerManager`.
- `WindowsServerManager` → `WslHost`.
- `WindowsSharedFolders` → `WslHost`, `windowsPaths`.
- Renderer → desktop IPC (preload) → `WindowsSharedFolders`.
- Forbidden:
  - anything in the Linux (the node, the engine) reaching `WindowsSharedFolders` or C-W2;
  - the renderer writing C-W2 except through the IPC;
  - `WslHost` deciding policy.

## B.11 Removal Plan

- On Windows, the native start path of `WindowsServerManager` (the spawn of `dist/app.js` with `ELECTRON_RUN_AS_NODE`) is replaced by the held `wsl.exe` process. The Windows-only code that served it is removed: `forceStop`'s `taskkill` of the native tree becomes the end of the held process.
- **The Windows app's server bundle (DEC-015, SR-010).** The Windows build stops preparing and bundling it:
  - `package.json` `build:electron:windows` drops `pnpm prepare-server`;
  - `prepare-server:windows` and `scripts/prepare-server.mjs` are removed when nothing else uses them;
  - `build/scripts/build.ts` `extraResources` `resources/server` (l. 247-249, 456) apply to mac and linux only;
  - `.github/workflows/release-desktop.yml`'s Windows job drops its Prisma engine and server-root checks (l. 579-600);
  - `WindowsServerManager.getServerRoot` goes.

  The implementation lists every reader of `resources/server` or `getServerRoot` on Windows with its disposition before removing, and the reviewer checks that list.
- **The devkit (`autobyteus-application-devkit`).** `standardAutoByteusInstallLocations` returns none for `win32` (`autobyteus-installation.ts` l. 160-163). An installation without `resources/server` refuses: "This AutoByteus has no engine for the devkit: on Windows, AutoByteus runs in its own Linux. Use an AutoByteus on macOS or Linux (`--autobyteus <path>`)." It ships as the devkit's next breaking version; npm publication is a separate release decision.
- **DESIGN.md rule 9, third exception:** one sentence added, that the Windows app carries no engine since autobyteus-792 (DEC-015), on the founder's word.
- Nothing else becomes dead. Mac and Linux managers are unchanged.

## B.12 UI (integrated design, two corrections under DEC-009's delegation)

1. **The first-start steps.** In shape B, the Linux and AutoByteus are one download (C-W1, about 2.3 GB, measured at the first release build). The four steps become:
   1. Turn on WSL (unchanged);
   2. Download AutoByteus · "{done} of 2.3 GB";
   3. Set up on {drive}: · "about 30 seconds";
   4. Start.

   Every other screen stays.
2. **The Your AutoByteus row.** Its menu loses "Edit folders": AutoByteus sees the whole Shared folders list, and its note says so. It keeps Restart and the remove footnote.

These go to the Product UI/UX Designer as a result correction. They are copy and one menu item, so implementation follows the corrected spec.

## B.13 Verification Plan (maps to AC-B1…AC-B11)

- **Unit and component tests with scripted `wsl.exe`:** the drive rule, the Windows refusals, C-W3, the setup's step machine (resume after restart), C-W2 reads (missing or unreadable), the UC-B8 screens, the IPC order and rollback of DS-B3.
- **The real PC** (the founder's, DEC-003 rules; a test-owned install of a build of this branch):
  - AC-B1: unelevated first start on D:, times and sizes;
  - AC-B3: isolation as P-22, and a shared folder seen read-only and read, write by the user;
  - AC-B5: later opening, an update, Restart;
  - AC-B6: held 10 min idle;
  - AC-B7: his distributions untouched;
  - AC-B8: Shared folders;
  - AC-B10: uninstall.
- **AC-B2 (WSL off):** not possible on his PC. An evidence decision at that point (a clean Windows 11 cloud VM with nested virtualization, or the accepted risk with Microsoft's documented flow).
- **Computers (UC-B6):** when 800's `linux-x64` build is delivered, one computer in a VM inside AutoByteus's Linux, with a shared folder.
- **Release:** the archive build in a `build_only` release run (rule 12).

## B.14 Design Walk (Principle 19)

- **UC-B1:** DS-B1 → DS-B8 → DS-B2. Every step has its owner (B.9); a failed download or import leaves no distribution and shows Try again; WSL off → prompt and restart → `RunOnce` → resume at download.
- **UC-B2:** the drive rule in `WindowsSetup`; C: never below 5 GB free (checked again before import).
- **UC-B3:** DS-B2. App updated → DS-B4. Today "Update automatically" is never set on the embedded entry (`types/node.ts`, `NodeEntry.autoUpdate`), so it is not reused as a setting. On Windows, `WindowsServerManager`, after the node answers health, compares the node's version (`/rest/node-update` status, C1) with the app's. On a difference, it requests the update to the app's version through the same `nodeUpdateClient` and shows "Updating AutoByteus to {v}…" until the node answers with the new version. The starter keeps the data (C2–C4).
- **UC-B4:** the node as the ordinary user; mounts only from C-W2 (DS-B3); P-22.
- **UC-B5:** the 808 card on a Linux node; the row and Restart (DS-B5).
- **UC-B6:** unchanged core path; the Linux engine (800) in the node; KVM in WSL (P-16); `kvm` group (C-W1).
- **UC-B7:** DS-B7.
- **UC-B8:** the checks in DS-B8 (Windows 10 → "needs Windows 11"; ARM → not supported yet; virtualization off; managed PC: the prompt refused → Try again with the reason).
- **UC-B9:** Mac and Linux files untouched (B.5); their server bundle and the devkit's Mac/Linux entry unchanged.
- **REQ-B11 (DEC-015):** the Windows build without the server; the devkit's Windows refusal (B.11).
- **Open:**
  - the mount namespace for root's drvfs mounts without systemd (W-07 was with systemd; the implementation checks that a mount made by `wsl -u root` is visible to the held node process, else it uses `nsenter -t 1 -m`);
  - the archive's measured size.
