# Implementation handoff — autobyteus-840 parts 2, 3 and 4 (the desktop waits for its X server; the Linux's own files follow the app; the Windows update installs silently) • IR-004

**Design Impact on part 4: AC-11 cannot be met as written, so the package is held for the Solution Designer's decision before source review.** The released beta.3 starts the update to the next beta, and it passes `isSilent` false; the new value takes effect only from the update after that. See "Design Impact".

Parts 2, 3 and 4 are implemented as designed and checked on macOS. **Nothing has run on WSL or Windows**: neither the WSL archive nor the Windows app is built, so AC-4, AC-6 (archive), AC-7, AC-8 (on a PC), AC-10 (released bytes) and AC-11 are open. Source and tests at `3a0e024106` (part 4) on `3c8e7bf626` (part 3) and `da9cf9ba9d` (part 2), branch `codex/autobyteus-840-windows-follow-ups`, ticket base `960f5cdd2f`. Not pushed.

Part 1's handoff (IR-001, released as v1.5.17-beta.3) is this file at `309b61f9e9`; part 2's own (IR-002) at `f39f27d278`.

## Upstream artifact package

All in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups/tickets/in-progress/autobyteus-840-windows-follow-ups`: `requirements-doc.md` (parts 2, 3 and 4 Approved), `investigation-notes.md` (P-5…P-10), `design-spec.md` ("Part 2", "Part 3", "Part 4"), `solution-revision-record.md` (SR-002…SR-006), `design-review-report.md` and `architecture-review-revision-record.md` (ARCH-REV-002 Pass, 9.95, on SR-004; part 4 had no architecture review, Small / Low), `handoff-design-part2.md`, `handoff-design-part3.md`, `handoff-design-part4.md`, `follow-ups.md`.

- Implementation cycle: fourth round of this ticket. Revision record: [implementation-revision-record.md](implementation-revision-record.md), IR-004. CRR, API-REV, DR for parts 2 to 4: N/A.

## Routing classification

- Task size **Medium**, architectural risk **High** (design spec, Part 3): **confirmed**. A new update path that runs as root before every start, in two packages and the Windows build. Parts 2 and 4 (each Small / Low) travel with it.
- Next: the Solution Designer decides AC-11; then independent source review, then API/E2E.
- **Design Impact: part 4** (below). No size or risk change for parts 2 and 3. Under option B, part 4 reaches the design's escalation trigger (installer configuration).

## Design Impact — the running app, not the new installer, decides silence

- `quitAndInstall` runs in the **installed** app and builds the arguments of the **downloaded** installer. Tags `v1.5.17-beta.2` and `v1.5.17-beta.3` call `quitAndInstall(false, true)` (`appUpdater.ts` l.331, electron-updater 6.8.9).
- So beta.3 → next beta starts the new installer with `--updated --force-run` and no `/S`: the setup pages appear again, whatever the new build's `appUpdater.ts` says. AC-11 names that update.
- **Option A — accept one more interactive update.** No code change. AC-11 moves to the update after the next beta. It changes approved behavior, so the founder has to know.
- **Option B — the new installer goes silent by itself.** A `customInit` macro in the NSIS include the project already ships (`autobyteus-web/build/windows/uninstall.nsh`, `nsis.include`): `${If} ${isUpdated}` → `SetSilent silent`. Read in app-builder-lib 25.1.8: `customInit` runs in `.onInit`; a silent all-users update elevates (`installer.nsi`), and a silent assisted installer reopens the app on `--force-run` (`installSection.nsh`), which beta.3 already passes. **Not built or run.** It would meet AC-11 as written.

## What changed

| Concern | Files (`autobyteus-server-ts/docker/wsl/`, `autobyteus-web/`) |
| --- | --- |
| The layer and its one installer | `layer/` (the five files moved by `git mv`), new `layer/install-wsl-layer.sh` |
| Image build and archive check | `Dockerfile.wsl` (one `RUN` of the installer replaces the `COPY` lines and generate step), `check-archive.sh` (id equals the checkout's) |
| Part 2 | `layer/wait-for-x-wsl.sh`, `layer/desktop-programs.mjs`, `layer/autobyteus-wsl-start` |
| Windows build | new `build/scripts/wslLayerBundle.ts`; `build.ts` packs it and adds `win.extraResources` |
| App | new `electron/windows/wslLayer.ts`; `WslHost.rootWithInput`; `WindowsServerManager.prepareStart` |
| Part 4 | `electron/updater/appUpdater.ts`: `quitAndInstall(true, true)` and its comment; three updater specs |

`.gitattributes` (`layer/**` as LF) was already committed with SR-004; `git ls-files --eol` shows `attr/text eol=lf` on all six layer files.

## Behavior trace

| UC / AC | Implemented path | Result |
| --- | --- | --- |
| UC-2, REQ-4, AC-4 | Starter removes the stale X99 socket and lock → `supervisord` → the four X programs run as `wait-for-x-wsl.sh <command>` | Tested. **Not run on WSL.** |
| REQ-5, AC-5 | The wrapper `exec`s after 30 s without a server | Tested |
| REQ-6, AC-6 | No file under `docker/` outside `wsl/` changed | Docker side holds; **archive build not run** |
| UC-3, REQ-7, AC-7 | `prepareStart` (after stopping an earlier node) → `syncWslLayer` → `wsl.exe … -u root --exec /bin/bash -c <fixed script>` with the bundle on stdin → installer → on `restart`, `terminate` → hold | Tested; chain run on the real base inputs (IMP-17). **Not run on a PC.** |
| REQ-8, AC-8 | Same id: `LAYER unchanged`, nothing written | Tested, IMP-17 |
| REQ-9, AC-9 | Stage and check all; write all `.new`; rename, `wsl.conf` last; mark last. A failure or missing bundle is logged and the start goes on | Tested: bad script, rejected `base.conf`, missing VNC script or layer file, interrupted rename |
| REQ-10, AC-10 | Image build runs the installer; `check-archive.sh` compares the id; the packer takes only LF, and in CI only `HEAD`'s bytes | Packer, script and installer agree on the id (IMP-17). **Release artifacts not compared.** |
| UC-4, REQ-11, AC-11 | The one explicit install call (`AppUpdateInstallAttempt`) → `quitAndInstall(true, true)` → installer arguments `--updated /S --force-run` | Argument tested. **AC-11's named update cannot pass** (Design Impact). Not run on Windows. |
| REQ-12, AC-12 | macOS' updater takes no arguments; AppImage reads only the run-after value, which stays true | `updates` web tests pass (IMP-21) |

Changes stayed within the requirements' Scope Guardrail: **Yes**.

## Assumptions, risks, design health

- **Rename order.** The design fixes only "`wsl.conf` last". A file that another one names is renamed first (the wrapper and VNC script before `desktop-wsl.conf`), so an interrupted replace never leaves supervisor naming a script that is not there yet.
- `rootWithInput` has a fourth, optional argument, the start's abort signal, so a cancelled start also ends `wsl.exe`. Whether that ends the installer inside the Linux is **not verified**; an unfinished install has no mark and is done again.
- **The image contract** (design, AR-002) also covers `sha256sum`, `install`, `find`, `sed`, `grep`, `cmp`: essential packages of the Debian family, not checked on a released archive. AC-7 on the PC does that.
- `LAYER_ROOT` is read only by tests, which DESIGN.md rule 11 speaks against. The approved design names it; I followed the design.
- An existing install should log `Linux layer installed <id>` with no restart at its first start (`wsl.conf` is unchanged since 792), then `Linux layer unchanged <id>`. These app log lines carry the installer's `LAYER` result.
- Design assessment matched. No compatibility path: the old `docker/wsl/` locations are gone, with no copies left. Nonempty lines: `build.ts` 450 (+7), `windowsServerManager.ts` 240 (+20). Persisted data: **Not Affected** (system files and a new `/etc/autobyteus/wsl-layer-id`; no user data).
- Part 4: the design names `appUpdater.spec.ts`; `appUpdaterAutomatic.spec.ts` and `appUpdaterAutomaticMac.spec.ts` assert the same call and were updated too.
- Part 4: `autoInstallOnAppQuit` is on, so an ordinary quit after a download already installed silently, without reopening (`install(true, false)`); unchanged. "Every install path goes through this one call" holds for the explicit installs.
- `appUpdater.ts` is now at 500 nonempty lines (+2, the comment): the next change to it needs a split first.
- For docs sync: `autobyteus-web/docs/electron_packaging.md` does not yet describe the layer update or the silent Windows install.

## Test Impact Plan

Written before each part's code (part 2 at `c35f87370f`, part 3 at `f39f27d278`); neither grew.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `build-release` | The layer moves and the image build changes; the Windows build gains a packing step | 3: the `COPY` lines and generate `RUN` replaced |
| `desktop-shell` | `electron/windows` and `WindowsServerManager.prepareStart` | — |
| `others` | Every ticket | — |

Not picked: `updates` (no updater or node-update code; C1–C4 untouched), `computers`, `server-lifecycle`.

| Name or owner | Tests found | Decision |
| --- | --- | --- |
| layer file paths | `docker/wsl/tests/{desktop,start,wait-for-x}.test.mjs`; `wslHost.spec.ts` (installed path) | Needs Update; Still Valid |
| `WindowsServerManager` | `…Shutdown` and `…PortCheck` specs (mocks lacked `app`); `…Connections`, `StartupDelayLifecycle`, `embedded-ipc-shutdown.e2e` | Needs Update; Still Valid |
| `WslHost` | `wslHost.spec.ts`; `windowsPortHolder.spec.ts` | Add; Still Valid |
| `build.ts`, `extraResources` | `product-license-packaging`, `novnc-package-contract`, `isolated-launch-marker`, `test_install_from_lockfile.py`, `electronE2ELaunchPreparation` | Still Valid |
| new | `layer.test.mjs`, `wslLayer.spec.ts`, `WindowsServerManagerLayer.spec.ts`, `wslLayerBundle.spec.ts` | Add |

**Part 4** (written at `4b01d191a1`, before its code). Picks `updates` (the desktop updater's install call; cross-cutting kind 3, a behavior replaced) and `others`. `desktop-shell` excludes the updater by its catalog entry.

| Name or owner | Tests found (`quitAndInstall`) | Decision |
| --- | --- | --- |
| install arguments | `appUpdater.spec.ts`; also `appUpdaterAutomatic.spec.ts` and `appUpdaterAutomaticMac.spec.ts`, which the design does not name | Needs Update: `(true, true)` |
| other `updates` web specs (Electron, Nuxt) | assert no arguments | Still Valid |
| `updates` server unit and e2e | no server file or server-client contract changed | Still Valid; not run |

## Checks Run

macOS 26.5.2 arm64, Node 22.23.1, `env -i` with scratch HOME and a physical scratch `TMPDIR`, one heavy run at a time; load 40–130. Installer tests stand in for `chown` and GNU `mv -T` through `BASH_ENV`, leaving its bytes as shipped.

| Check and evidence | Commit | Code exercised | Result and locator |
| --- | --- | --- | --- |
| [IMP-14](evidence/IMP-14-layer-red.log) | `f39f27d278` + tests, files moved | `docker/wsl/` before the installer | Expected Fail: the 11 new cases only ("# pass 39", "# fail 11") |
| [IMP-15](evidence/IMP-15-app-red.log) | as above | Electron and build before their code | Expected Fail: new cases only ("6 failed \| 110 passed", two new files do not import) |
| [IMP-16](evidence/IMP-16-layer-green.log) | as committed in `3c8e7bf626` | All WSL image tests | Pass, "# pass 50", "# fail 0" |
| [IMP-17](evidence/IMP-17-bundle-chain.log) · [script](evidence/IMP-17-bundle-chain.sh) | `3c8e7bf626` | Compiled packer (release mode) → app script → installer on the pinned base's real `base.conf` and `start-vnc.sh`; a `core.autocrlf=true` checkout | Pass: "LAYER installed … restart", then "LAYER unchanged", mark equals `--id`; layer files "CR-lines=0 same-bytes=yes" (control file 77 CR lines) |
| [IMP-18](evidence/IMP-18-groups.log) | `3c8e7bf626` | `build-release` (WSL, node, scripts, Python, web), `desktop-shell` (Electron, web), `others` web, module-cycle and catalog tests | Pass: WSL 50, node 78, scripts 101, Python 280 (4 skipped), web 80 + 1 skipped; desktop-shell Electron 385; web 71 + 1 skipped; tree checks 116. Reused after `3a0e024106`: none of these tests imports `appUpdater` |
| [IMP-19](evidence/IMP-19-gates.log) | `3a0e024106` | Web type gate, web and localization guards, literals, catalog, module cycles (`--ticket`), licensing, hygiene | Pass: "production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)", catalog "3593 test files in 65 groups … OK", "no new reciprocal folder pair" |
| [IMP-20](evidence/IMP-20-part4-red.log) | `4b01d191a1` + specs | The three updater specs before the code change | Expected Fail: "9 failed \| 77 passed", all on `[ true, true ]` |
| [IMP-21](evidence/IMP-21-part4-updates.log) | as committed in `3a0e024106` | The `updates` group, Electron and web | Pass: Electron "280 passed (280)", web "99 passed (99)" |

Still standing (nothing they run changed): `server-starter` and the `build-release` server units (IMP-12); server `others`, `autobyteus-ts` and the conversation-order harness (IMP-06); the server type gate (IMP-08). `native-input-history` fails to load on the base (autobyteus-823 FU-001).

- Base merged this round: **No.**
- **Not run, owed before the merge** (build inputs changed): the WSL archive build with `check-archive.sh`; the Windows build (`build-windows`, which packs the bundle through electron-builder); the Server Docker Release's build-only run for `docker/**`. They need Linux with Docker, Windows, or a pushed branch.
- **Not run:** anything on WSL or a Windows PC, real `wsl.exe`, supervisor, GNU `mv`/`install`, the Linux installer's Go tests, a real app update on any platform, the `updates` server tests (no server file changed).

## Rendered result

Not Applicable: no screen or text changes.

## For review, then API/E2E

- **AC-4:** mirrored mode, three starts, under 15 s from the screen server's start to the desktop drawn. A wrapped program keeps the wrapper's start time, so time a child (the panel).
- **AC-7, AC-8:** with a `build-windows` artifact (the next beta or a build-only run), never a local Mac build: an existing setup updated to it logs `Linux layer installed`, then `unchanged` at the next start; data, sign-ins and shared folders unchanged.
- **AC-11:** as decided under "Design Impact". Watch for: no setup page, at most Windows' permission prompt, the app reopens by itself, then the in-place server update.
- **AC-10:** extract `wsl-layer.tar` from the installer's resources and compare `install-wsl-layer.sh --id` with the `build-wsl` archive's `/etc/autobyteus/wsl-layer-id`.
- WSL tests: `node --test "autobyteus-server-ts/docker/wsl/tests/*.test.mjs"` (FU-840-03).
- Founder's PC: nothing installed or changed there without his word.
