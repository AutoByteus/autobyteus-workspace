# Docs Sync Report — autobyteus-840

## DR-001 · Part 1, "Restart now" (FU-792-14)

- Trigger: API/E2E Pass (API-REV-001), direct route.
- Bootstrap base: `origin/personal` `960f5cdd2f`.
- Integrated base used for docs sync: `origin/personal` `64ff07346d`, merged as `b98555daca` (ticket files only).
- Post-integration verification: release-deployment-report.md, DR-001.

### Why docs were updated

The packaging guide describes the Windows first start and its one restart, but
not what "Restart now" does when Windows refuses, nor the variable the restart
command cannot run without.

| Doc | Why reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/electron_packaging.md` | Describes the Windows first start | Updated | Restart now, refusal, `COMPUTERNAME` |
| `README.md`, `autobyteus-web/README.md`, `docs/settings.md` | Might describe the first start | No change | Nothing about the restart step |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rule files | No change | The change breaks no rule and needs none |

### Durable knowledge promoted

| Topic | What a reader needs | Source | Doc |
| --- | --- | --- | --- |
| Reduced environment for Windows programs | `shutdown.exe` exits 203 without `COMPUTERNAME` | investigation-notes P-1 | `electron_packaging.md` |

No component was removed or replaced.

**Result: Pass.** Next: finalization.

## DR-002 · Parts 2 to 4: black desktop, Linux layer update, silent Windows update

- Trigger: code reviewer after API/E2E Pass (API-REV-002) and CRR-002 (test-code review not applicable: no durable test changed), reviewed route, Medium / High.
- Integrated base used for docs sync: `origin/personal` `76002e753d`, merged as `5465e547c6`.
- Post-integration verification: release-deployment-report.md, DR-002.

### Why docs were updated

The packaging guide is where the WSL build, the Windows first start and updates
are described. It named the old layer folder and said nothing about the layer
update or the silent install.

| Doc | Why reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/electron_packaging.md` | WSL build, Windows first start, updates | Updated | layer folder `docker/wsl/layer/`; the screen-server wait; "The layer follows the app"; "Installing an update" |
| `autobyteus-server-ts/docs/modules/node_desktop.md` | Names `docker/wsl/` | No change | The two paths it names are still right |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rule files | No change | The change breaks no rule and needs none |

### Durable knowledge promoted

| Topic | What a reader needs | Source | Doc |
| --- | --- | --- | --- |
| What the layer can carry | A layer file uses only what every released archive has; a new package, base image or starter needs a base swap the app cannot do yet | design-spec, part 3 | `electron_packaging.md` |
| Same bytes on both builds | The layer id is a hash; LF is forced and the Windows build fails on a carriage return | design-spec, part 3 | `electron_packaging.md` |
| Why the installer silences itself | The installer's arguments come from the version already installed | `build/windows/uninstall.nsh` | `electron_packaging.md` |
| Why the desktop waits for the screen server | WSL mirrored networking does not refuse a closed 127.0.0.1 port | investigation-notes P-5, P-6 | `electron_packaging.md` |

Moved: `autobyteus-wsl-start`, `desktop-programs.mjs`, `supervisord-wsl.conf` and
`wsl.conf`, from `docker/wsl/` to `docker/wsl/layer/`.

Noted, not changed: CR-1 (code review, Low), the header comment in
`docker/wsl/layer/desktop-programs.mjs` (lines 1-2) is wrong. Editing any layer
file changes the layer id, so the released bytes would differ from the validated
ones. Left for the next layer change.

**Result: Pass.** Next: finalization.

## DR-003 · Task closed

| Doc | Why reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/electron_packaging.md` | P-11: an unattended update also leaves the app closed | Updated | "Installing an update" |
| `release-notes.md` (ticket) | Same | Updated | the permission-prompt sentence |

**Result: Pass.**
