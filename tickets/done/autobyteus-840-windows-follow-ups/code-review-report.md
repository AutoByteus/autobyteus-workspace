# Code Review Report — autobyteus-840 parts 2, 3 and 4 (IR-005)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` parts 2, 3 and 4 (UC-2…UC-4, REQ-4…REQ-12, AC-4…AC-12, DEC-4…DEC-9), Approved
- Investigation Notes Reviewed As Context: `investigation-notes.md` P-5…P-10
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` SR-002…SR-007
- Design Spec Reviewed As Context: `design-spec.md` "Part 2", "Part 3", "Part 4"
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-840-01…03); base image source `browser_docker/Dockerfile` (for C-3)
- Relevant Solution Revision IDs: SR-002…SR-007
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass 9.95 on SR-004; part 4 had no architecture review, Small / Low)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-005)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-002, IR-004, IR-005
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: implementation engineer, IR-005, parts 2–4 ready for source review
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Reviewed commit: `cb29e42e19` (source at `bbc6d242a3`; `git diff bbc6d242a3..cb29e42e19 -- . ':!tickets'` is empty), base `960f5cdd2f`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High` (part 3: a root installer runs in the user's Linux before every start)
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. 13 source files in two packages plus the Windows build; one new deployment path. Parts 2 and 4 (each Small / Low) travel with it.

## Review Scope

- Changed implementation and behavior reviewed:
  - Part 2: the desktop's X programs wait for their X server.
  - Part 3: the Linux layer, its installer, the image build, the Windows bundle and the app's sync before each start.
  - Part 4: the silent Windows update, on both the app side and the installer side.
- Files and areas reviewed:
  - `autobyteus-server-ts/docker/wsl/{layer/*, Dockerfile.wsl, check-archive.sh, tests/*}`
  - `autobyteus-web/build/scripts/{build.ts, wslLayerBundle.ts}`, `build/windows/uninstall.nsh`
  - `autobyteus-web/electron/windows/{wslHost.ts, wslLayer.ts}`
  - `autobyteus-web/electron/server/windowsServerManager.ts`
  - `autobyteus-web/electron/updater/appUpdater.ts`
  - their specs and `.gitattributes`
  - `scripts/release/build-wsl-archive.sh`, read for the Docker build context
  - electron-builder 25.1.8's NSIS templates and `fileMatcher.js`, read
- Explicit exclusions:
  - Part 1 (FU-792-14: `windowsSetup.ts`, `WindowsFirstStartView.vue`, `COMPUTERNAME`, their specs and localization). It was proven in API-REV-001 and released as v1.5.17-beta.3; it shares the diff range but is not part of IR-005.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Each part's Scope Guardrail was read.
- Design spec's use cases and production paths verified against the implementation: yes. Every Part 2/3/4 sentence was mapped to the code line that does it (table below).
- Design review report and round confirmed: ARCH-REV-002 Pass, on SR-004. SR-005…SR-007 came after it:
  - SR-005 and SR-006 record decisions;
  - SR-007 (part 4's installer hook) is Small / Low and was built as written.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-2 | Confirmed | Starter `--start`: `install -d -m 1777 /tmp/.X11-unix`, then `rm -f -- /tmp/.X11-unix/X99 /tmp/.X99-lock` (`layer/autobyteus-wsl-start:182,185`), after `stop_desktop`/`end_user_session`. `generate` prefixes the four X programs with the wrapper (`desktop-programs.mjs:9-10,28-29`), and `check` asserts it (`:33-34`). The wrapper polls `-S /tmp/.X11-unix/X${DISPLAY#:}` every 0.1 s for at most 30 s, then `exec "$@"` (`wait-for-x-wsl.sh:7-13`) (REQ-5). |
| UC-3 | Confirmed | `prepareStart` (`windowsServerManager.ts:81-87`) does three things in order: (1) a health probe; (2) `stopDistribution` when an earlier node answers; (3) `syncLayer` (`:92-106`). `syncLayer` skips when not packaged (`:94`), calls `syncWslLayer(host, join(resourcesPath,'wsl-layer.tar'), signal)`, and logs the result. On `restart` it calls `host.terminate()` (`:100`). On an error it logs a warning and the start goes on (`:101-104`). `syncWslLayer` (`wslLayer.ts:7-21`) sends the fixed script and the bundle bytes through `WslHost.rootWithInput` (`wslHost.ts:58-69`), with 120 s and the start's signal, and parses one `LAYER` line. The installer (`install-wsl-layer.sh`), step by step: the id over the fixed source list (`:22,35`); unchanged → exit, writing nothing (`:45-48`); clear leftovers (`:51-56`); stage and check everything (`:59-74`); write every `.new` (`:78-81`); rename in order, `wsl.conf` last (`:24-31,82-85`); the mark last (`:87-89`). |
| UC-4 | Confirmed | `quitAndInstall: () => autoUpdater.quitAndInstall(true, true)` (`appUpdater.ts:333`). `customInit` in `build/windows/uninstall.nsh:4-8` does `${If} ${isUpdated}` → `SetSilent silent`, and it is included through `nsis.include` (`build.ts:268`). In app-builder-lib 25.1.8, `customInit` runs in `.onInit` right after `initMultiUser` (`installer.nsi:70-74`). The install section elevates a silent update of a per-machine install itself (`installer.nsi:94-112`, `$hasPerMachineInstallation` set by `initMultiUser`). An assisted installer starts the app only when `isForceRun` and `Silent` (`installSection.nsh:106-108`). A running app is closed without a prompt on `isUpdated` (`allowOnlyOneInstallerInstance.nsh:53-65`). |

### Design sentence → code line (Part 3, High)

| Design sentence | Code |
| --- | --- |
| One `layer/` folder; the files moved | `git diff -M`: four renames plus two new files; no reference to the old paths is left (`git grep` over `docker/wsl/{desktop-programs.mjs,…}` outside `tickets/`: 0 hits) |
| `.gitattributes` makes `layer/**` LF everywhere | `.gitattributes:2` |
| Installer step 1: the id over the fixed list, in order; `--id` prints only it | `install-wsl-layer.sh:22,35,37-41` |
| Step 2: unchanged → `LAYER unchanged`, writes nothing | `:45-48` (before any `rm`/`mkdir`) |
| Step 3: stage and check (copies, generate + check, `sed` + `grep`, `bash -n`) | `:59-74` |
| Step 4: all `.new` files with `install -o root -g root -m`, then `mv -fT`, `wsl.conf` last; `cmp` decides `restart` | `:76-85`; order `:25-31` |
| Step 5: the mark last, staging removed, `LAYER installed <id>[ restart]` | `:86-91` |
| Step 6: `LAYER_ROOT` prefixes every absolute path, for tests only | `:18-20,51-91` (see C-1) |
| Image build: one `RUN --mount … install-wsl-layer.sh` | `Dockerfile.wsl:13-15`; the build context is `docker/wsl` (`scripts/release/build-wsl-archive.sh:8,17`) |
| `check-archive.sh`: the id equals the checkout's; the wrapper is executable | `check-archive.sh:31,34` |
| Windows build: pack `resources/wsl-layer.tar`; no `\r`; under `CI`, `HEAD`'s bytes; locally only a warning | `wslLayerBundle.ts:25-38`, `build.ts:450-454`. `win.extraResources` (`build.ts:262`) is merged with the top-level list by electron-builder (`fileMatcher.js:241-244`). `resources/` is git-ignored (`autobyteus-web/.gitignore:8`). |
| `WslHost.rootWithInput`: `wsl.exe -d <name> -u root --exec /bin/bash -c <script>`, reduced `environment()`, stdin input | `wslHost.ts:58-69` (`WSLENV` is `''`) |
| `syncWslLayer`: the fixed script, `{state,id,restart}` from the `LAYER` line, other output an error, 120 s, abort signal | `wslLayer.ts:7-21` |
| `prepareStart`: after the stop; log; `restart` → `terminate` before the hold; an error is logged and the start goes on; development run skips; a packaged app without the bundle is a logged error | `windowsServerManager.ts:85-106` (`readFile` ENOENT lands in the `catch`) |
| Trust: the bundle comes from the app's resources, and GNU tar refuses `..` | `wslLayer.ts:7-8` (`--no-same-owner`, private `mktemp -d` under `umask 077`, `trap` cleanup) |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface / Event | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-2, REQ-4, REQ-5 | System | Starter | The desktop draws within seconds in mirrored mode | Every `--start` | Normal | Starter → supervisord → wrapper → X program | The program starts once X99 exists; otherwise after at most 30 s | P-5, P-6; requirements part 2 | Supported Normal Scenario | Use |
| S-2 | UC-3, REQ-7, REQ-8 | User / System | Windows user with an existing setup, after an app update | The Linux's files follow the app | App start | Normal | `prepareStart` → `syncWslLayer` → installer → hold | `installed` once, then `unchanged` | Requirements part 3; DEC-7 | Supported Normal Scenario | Use |
| S-3 | UC-3, REQ-9 | System | Installer | A broken bundle or base never leaves the Linux unable to start | Installer check failure, or an interrupted run | Explicit Edge | Stage → check → exit non-zero; the app logs it and starts with the earlier files | Nothing is replaced; the next start retries | AC-9 | Supported Explicit Edge Scenario | Use |
| S-4 | UC-3, REQ-10 | Operational | Release build | A new setup's first start finds the layer unchanged | `build-wsl` + `build-windows` from one commit | Normal | The image build runs the installer; the packer takes the committed LF bytes | Mark id = bundle id | AC-10, AR-001 | Supported Normal Scenario | Use |
| S-5 | UC-4, REQ-11, REQ-12 | User | Windows user accepting an update | No setup pages; the app reopens | "Restart to update" / automatic install | Normal | `quitAndInstall(true,true)`; the new installer's `customInit` | Silent install, at most a UAC prompt, app reopened | 840-F4, DEC-9, SR-007 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | `LAYER_ROOT` (`install-wsl-layer.sh:18`) and `WAIT_FOR_X_SECONDS` (`wait-for-x-wsl.sh:8`) are read only by tests (DESIGN.md rule 11) | DESIGN.md rule 11; design Part 3 step 6, Part 2 change 1 | — | Inert in production: (1) `rootWithInput` passes `WSLENV=''` (`wslHost.ts:61`, `environment()`); (2) the image build sets neither; (3) the starter strips inherited variables before supervisord (`autobyteus-wsl-start` "Strip inherited variables") | Handoff "Assumptions" records the `LAYER_ROOT` deviation; the approved design names both | Reject (as a finding) | — | Deviation recorded; the reason holds. AC-9 and AC-5 require tests of a root installer and a 30 s wait. The only seam-free alternative is a root Linux filesystem (Docker), which this team may not use locally, and the archive check covers the real path. Recorded under Structural Checks as `Pass — deviation recorded, reason holds`. |
| C-2 | Aborting or timing out `rootWithInput` ends `wsl.exe`; whether it ends the installer inside the Linux is not verified | S-3 | Start cancelled (quit or stop during start), or 120 s exceeded | An orphaned installer could overlap the next start's installer or the hold | Every target is replaced by an atomic rename of a complete `.new` file. Both runs carry the same bundle bytes. The mark is written only after all of a run's renames succeed (`:82-89`). A run that loses the shared staging folder exits non-zero, which is logged and retried. | Reject | — | Needs a cancel and a restart within the installer's seconds-long window, and even then every interleaving ends in the same file set. No mechanism is warranted. |
| C-3 | `find /usr /opt -name start-vnc.sh -print -quit` (`:67`) now runs on the user's ext4 (hash-ordered directories), not only in the image build | S-2 | Existing install, layer changed | Matters only if the base has two `start-vnc.sh` | Base image source: a single `COPY start-vnc.sh /usr/local/bin/start-vnc.sh` (`browser_docker/Dockerfile:201`). IMP-17 ran on the pinned base's real file. | Reject | — | Not reachable with one copy |
| C-4 | `appUpdater.ts` 498 → 500 non-empty lines | Size rule `>500` | — | Not over the limit | `git show 960f5cdd2f:… \| grep -c .` = 498; HEAD 500 | Reject | — | Not over `>500`. The handoff already notes that the next change needs a split first. |
| C-5 | Rename order beyond "`wsl.conf` last" | S-3 | Interrupted rename | Supervisor would never name a missing script | `:25-31`: the wrapper and the VNC script come before `desktop-wsl.conf`, then `supervisord.conf`, the starter, and `wsl.conf` last. Tested by `layer.test.mjs` "every new file is written before any is replaced…" and by "an interrupted replace…". | Reject (verified correct) | — | — |
| C-6 | A silent run with both per-user and per-machine installs picks per-user | S-5 | Two installs on one PC | electron-builder's own `multiUser.nsh` choice for every silent update | Handoff part 4 | Reject | — | The Scope Guardrail excludes "per-user versus per-machine choice", and the founder has a single all-users install |
| C-7 | `desktop-programs.mjs:1-2` still says the script "runs from a read-only build/check mount, not the installed distribution". The installer now also runs it inside the user's installed Linux, from the app's private `/run/autobyteus-layer.*` folder (`wslLayer.ts:7-8`, `install-wsl-layer.sh:64-65`). | Design Part 3 (the layer table); the code's own documentation | Next reader of the layer | The comment misdescribes where and on what the script runs, now that the change added the runtime path | `git show 960f5cdd2f:…desktop-programs.mjs` lines 1-2 are identical: the comment was carried over by the move | Promote → CR-1 | This ticket | One-line comment fix |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | The UC table and the design→code table above. IMP-17 ran the chain end to end: the compiled packer (release mode), then the app's fixed script, then the installer on the pinned base's real `base.conf`/`start-vnc.sh`, with a `core.autocrlf=true` checkout. It gave `installed … restart`, then `unchanged`; mark = `--id`. | — |
| Matches supplemental artifacts | 1 | Pass | Part 4 hook as SR-007 says, checked in the templates (UC-4 row) | — |
| Data contract | 2 | Pass | The one new fact, `/etc/autobyteus/wsl-layer-id`, has one writer (the installer, `:87-89`) and one reader (the installer, `:45`; `check-archive.sh:34` compares it). The `LAYER` line is written at `:46,91` and parsed only at `wslLayer.ts:19`. | — |
| Persisted-data transition | 2 | Pass | Not Affected: system files only. Data, sign-ins and shares are untouched (the installer writes only the six targets, the mark and its staging folder). | — |
| Reusable owned structures | 2 | Pass | The file list lives only in the installer; the packer takes the whole folder | — |
| Shared-structure tightness | 2 | Pass | `WslLayer` is `{state,id,restart}` only | — |
| Data-flow spine preserved | 3 | Pass | Start spine: probe → stop → **sync** → port check → hold, as the design's "Order on an existing install" says (`windowsServerManager.ts:81-87`). The layer spine: build → tar → resources → stdin → installer. | — |
| Off-spine concerns | 3 | Pass | Logging only; a failure stays off the start's main line (`:101-104`) | — |
| Design health | 4 | Pass | The handoff's assessment matches. No compatibility path; old locations removed. | — |
| Ownership | 4 | Pass | The id algorithm exists only in `install-wsl-layer.sh` (`layer_id`). The build checks bytes, not ids. `WslHost` stays the only place Windows programs start (`rootWithInput`). Nothing else writes the layer's targets (`git grep` over `electron/`, `src/`, `docker/starter`: 0 writers). | — |
| Existing capability reuse | 4 | Pass | `tar` package (already a dependency), `environment()`, `executable()` | — |
| Repeated coordination | 4 | Pass | — | — |
| Duplication | 4 | Pass | The installer absorbs the old `Dockerfile.wsl` RUN, so the image build and the app share one implementation | — |
| Empty indirection | 4 | Pass | `wslLayer.ts` owns the fixed script and the result parsing; it is not a pass-through | — |
| Authoritative Boundary Rule | 4 | Pass | The manager calls `syncWslLayer` with its `host`, not wsl.exe directly | — |
| Dependency graph | 5 | Pass | New edges: `electron/server/windowsServerManager → electron/windows/wslLayer → (type) wslHost`, and `build/scripts/build → wslLayerBundle`. The `server → windows` direction already existed (`windowsPortHolder`, `WslHost`). IMP-25 `pnpm check:module-cycles --ticket`: "new reciprocal folder pairs: 0" (`evidence/IMP-25-gates.log:35-39`); source unchanged since. | — |
| Visible dependencies | 5 | Pass | `host` is passed in. `app.isPackaged`/`process.resourcesPath` are Electron's process facts, read where used, as elsewhere in the manager. | — |
| Interface clarity | 6 | Pass | `rootWithInput(script, input, timeout, signal?)`: one subject; `syncWslLayer(host, bundlePath, signal)` | — |
| SoC / file responsibility | 7 | Pass | — | — |
| File placement | 7 | Pass | Layer under `docker/wsl/layer/`, packer under `build/scripts/`, sync under `electron/windows/` | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | One name, "Linux layer", is used in the logs, comments and file names | — |
| Patch-on-patch | 9 | Pass | — | — |
| Test scenarios clear and aligned | 11 | Pass | `layer.test.mjs` covers AC-8, AC-9 (five break cases plus an interrupted rename), the id coverage, `restart` only on `wsl.conf`, and the rename order. `WindowsServerManagerLayer.spec.ts` covers the order, `restart`, failure, development run and cancel. `wslLayerBundle.spec.ts` covers the exact files, owners, CR, HEAD and the local warning. `windowsInstallerUpdate.spec.ts` covers the hook and the include. | — |
| Fixtures reusable, structure coherent | 11 | Pass | Each spec has one `setup`/`fixture` | — |
| No stale tests | 11 | Pass | `desktop`/`start` tests moved to `layer/` paths | — |
| Test Plan And Placement: changed tests outside the picked groups | 11 | None | Plan picks `build-release`, `desktop-shell`, `updates`, `others`. `pnpm test-catalog:files build-release desktop-shell updates others` places every changed test in a picked group: `docker/wsl/tests/*` and `wslLayerBundle.spec.ts` → `build-release`; the Electron server/windows specs → `desktop-shell`; the four updater specs → `updates`. | — |
| Test Plan And Placement: folder and name | 11 | Pass | New tests sit beside their group's existing ones (`electron/windows/__tests__/desktop-shell/`, `scripts/__tests__/build-release/`, `electron/updater/__tests__/`, `electron/server/__tests__/`), and their names say what they prove | — |
| Test Plan And Placement: catalog | 11 | Pass | No new group or folder line needed. `node scripts/test-catalog/check.mjs`: "3594 test files in 65 groups, 718 folder lines; OK" (run by me at `cb29e42e19`). | — |
| API/E2E readiness | 11 | Pass | Owed and named in the handoff: the WSL archive build with `check-archive.sh`, the `build-windows` build, the Server Docker build-only run, and AC-4/7/8/10/11 on the PC with a `build-windows` artifact | — |
| Rule 11 (test-only values) | 10 | Pass — deviation recorded, reason holds | C-1 | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `docker/wsl/layer/install-wsl-layer.sh` | 0 | 86 | Pass | No | Pass | Pass | — | — |
| `docker/wsl/layer/wait-for-x-wsl.sh` | 0 | 13 | Pass | No | Pass | Pass | — | — |
| `docker/wsl/layer/autobyteus-wsl-start` | 208 | 211 | Pass | No | Pass | Pass | — | — |
| `docker/wsl/layer/desktop-programs.mjs` | 32 | 36 | Pass | No | Pass | Pass | CR-1 (comment) | Fix comment |
| `docker/wsl/Dockerfile.wsl` | 26 | 13 | Pass | No | Pass | Pass | — | — |
| `docker/wsl/check-archive.sh` | 73 | 76 | Pass | No | Pass | Pass | — | — |
| `build/scripts/build.ts` | 443 | 450 | Pass | No | Pass | Pass | — | — |
| `build/scripts/wslLayerBundle.ts` | 0 | 35 | Pass | No | Pass | Pass | — | — |
| `build/windows/uninstall.nsh` | 38 | 46 | Pass | No | Pass (the design places the installer hook in the one NSIS include) | Pass | — | — |
| `electron/windows/wslHost.ts` | 71 | 85 | Pass | No | Pass | Pass | — | — |
| `electron/windows/wslLayer.ts` | 0 | 17 | Pass | No | Pass | Pass | — | — |
| `electron/server/windowsServerManager.ts` | 220 | 240 | Pass | No | Pass | Pass | — | — |
| `electron/updater/appUpdater.ts` | 498 | 500 | Pass (at, not over) | No | Pass | Pass | — | Split before the next addition (handoff) |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | The layer update is the approved forward path (DEC-7). No old-path copies or dual locations remain. Part 4's installer-side hook serves the version already installed, as SR-007 decided; it is not a compatibility branch in the app. |
| No legacy retention | Pass | The old `COPY` lines and generate `RUN` were removed (`Dockerfile.wsl`) |
| Dead code removed | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why:
  - `autobyteus-web/docs/electron_packaging.md:242-248` still names the layer as `autobyteus-server-ts/docker/wsl/` (now `…/wsl/layer/`).
  - It does not describe the layer update before each start, or the silent Windows update.
- Files or areas likely affected: `autobyteus-web/docs/electron_packaging.md` (delivery's docs sync; the handoff notes it too).

## Additional Material Premise Validation

None new. ARCH-REV-002's premises (AR-001 LF bytes, AR-002 image contract) are confirmed in the code (`.gitattributes:2`, `wslLayerBundle.ts:30-36`, `install-wsl-layer.sh:10-14`). The contract's extra tools (`sha256sum`, `install`, `find`, `sed`, `grep`, `cmp`) are essential Debian packages. The released starter already uses `cmp`, `install` and `find` (`autobyteus-wsl-start`). AC-7 on the PC is the run proof.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 9.5 | CR-1 |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: **9.95 / 10**. Every category is at or above 9.2; no Medium or High finding.

## Findings

### CR-1 — `Low`, category 10: the layer script's header comment describes only its old place

- Contract: design Part 3 ("`desktop-programs.mjs` … makes `/etc/supervisor/wsl/desktop-wsl.conf` … from the base's `base.conf`" on an existing install too); candidate C-7.
- Problem: `autobyteus-server-ts/docker/wsl/layer/desktop-programs.mjs:1-2` says "This script runs from a read-only build/check mount, not the installed distribution."
  - Since this change, `install-wsl-layer.sh:64-65` also runs it inside the user's installed Linux, at every layer change, from the app's private `/run/autobyteus-layer.*` folder (`wslLayer.ts:7-8`).
  - A reader of the comment would conclude that changes to this script never reach existing installs, which is the opposite of part 3.
- Required action: say where it runs now. For example: "Run by install-wsl-layer.sh: in the image build and, on an existing install, from the app's bundle; never installed itself." This is a one-line comment change.
- Classification: `Local Fix`, implementation.
  - It does not block: one Low in category 10 passes the bar.
  - Note: editing a layer file changes the layer id, which is expected; any later layer change does the same.

## Follow-ups

- Follow-ups this review added: None.
- FU-840-03 (no workflow runs `docker/wsl/tests`) stands. It matters more now that AC-9's installer tests live there, but it is already recorded.

## Classification

Pass, with one `Low` (CR-1, `Local Fix`).

## Recommended Recipient

- `/api_e2e_engineer` (implementation-review Pass); informational note to `/implementation_engineer`.

## Residual Risks

- Nothing has run on WSL or Windows:
  - The installer has run only on macOS bash 3.2, with stand-ins for `chown` and GNU `mv -T`. Production runs bash 5 with GNU coreutils as root. The archive build (`Dockerfile.wsl` RUN plus `check-archive.sh`) is its first real run.
  - The NSIS hook has been compiled (IMP-24) but never run.
- Owed before the merge: the WSL archive build with `check-archive.sh`, the `build-windows` build, and the Server Docker build-only run.
- Owed on the PC with a `build-windows` artifact: AC-4, AC-7, AC-8, AC-10 (released ids match) and AC-11.
- Whether cancelling a start stops the installer inside the Linux is not verified (C-2). Rejected as harmless, but API/E2E may see an extra `LAYER` run in the logs after a cancelled start.
- `appUpdater.ts` is at exactly 500 non-empty lines.

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: Implementation Review, round 1, `Full Review`
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: overall 9.95 / 10; category 10 = 9.5 (CR-1 Low)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: reviewed commit `cb29e42e19`, source `bbc6d242a3`, base `960f5cdd2f`.
