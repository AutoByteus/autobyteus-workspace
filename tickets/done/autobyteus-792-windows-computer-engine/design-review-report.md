# Design Review Report — autobyteus-792 Part B (AutoByteus for Windows users)

Paths: `W/` = `autobyteus-web/` and `S/` = `autobyteus-server-ts/` in the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine` (branch `codex/autobyteus-792-windows-computer-engine` @ `804f5292d2`, SR-030; round 10 was at `69453a66e6`, SR-029; round 9 was at `9b5e510031`, SR-026; round 8 was at `fcf137d2da`, SR-025; round 7 was at `118ffd042b`, SR-021; round 6 was at `1bb57fcd40`, SR-016; round 5 was at `3b7664c186`, SR-015 (with SR-014); round 4 was at `ec40df59a9`, SR-013; round 3 was at `d6f885f37f`, SR-012; round 2 was at `2500a020fe`, SR-011; round 1 at `ea9993eb98`, SR-010; base `origin/personal` `631ac539d6`, 0 commits behind at round 9; at round 10 `origin/personal` is 15 commits ahead, all autobyteus-98 (`autobyteus-ts/src/agent/loop`, `autobyteus-server-ts/src/agent-work-journal/rendering` and docs), none in Part B's files).

**Latest: round 11, ARCH-REV-011, `Pass` (10).** See "Round 11" below and "Latest Authoritative Result" at the end. The meta block below is round 1's and 2's, kept as written.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md`, Part B (UC-B1…UC-B9, REQ-B1…REQ-B10, AC-B1…AC-B11; approved SR-005, revised SR-006/SR-008, DEC-011…DEC-014)
- Upstream Investigation Notes: `investigation-notes.md` (W-01…W-17, P-12…P-24)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-009, SR-010)
- Reviewed Design Spec: `design-spec.md` Part B (B.1…B.14) at `ea9993eb98`, cumulative (SR-009 plus SR-010). Part A and A2 are delivered and were not reviewed.
- Supplemental Task Artifacts Reviewed: `handoff-design-round-1.md`, `follow-ups.md` (FU-792-01…03), `product-design-brief.md`
- Relevant Solution Revision IDs: SR-010 (DEC-015: no server bundle in the Windows app; REQ-B11, AC-B12); SR-009 (Part B design, round 1); SR-008 (shape B, Windows 11 only)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Architecture Design Complete, SR-009, Large / High. SR-010 (`ea9993eb98`) arrived during the review and is reviewed cumulatively in this round.
- Prior Review Round Reviewed: ARCH-REV-001 (Fail, 8.6)
- Latest Authoritative Round: ARCH-REV-002. The round-1 sections below the round-2 section are kept as written. Where they say `Fail` for AR-001…AR-012, read "resolved in SR-011" (see the round-2 table).
- Current-State Evidence Basis: I opened the code at the cited lines.
  - Desktop: `W/electron/server/windowsServerManager.ts`, `baseServerManager.ts`, `managedBackendShutdownClient.ts`, `serverRuntimeEnv.ts` l.90-117, `W/electron/browser/browser-bridge-server.ts` l.20-79, `W/electron/application/electronApplication.ts` l.82, 315-330, 420.
  - Web: `W/stores/fileExplorerContentActions.ts` l.36-49, `W/composables/useNativeFolderDialog.ts`, `W/utils/mobileFeatureGates.ts` l.67-75, `W/components/chat/ChatWorkspaceMenu.vue` l.247-251, `W/composables/agentInput/useComposerFilePathDrop.ts` l.41, `W/composables/useEventMonitorFilePreview.ts` l.117, `W/components/settings/sharedFolders/ComputerEnginePanels.vue` l.1-13.
  - Server: `S/src/server-addressing/runs-in-container.ts`, `S/src/extensions/domain/extension-availability.ts` l.14-32.
  - Starter: `S/docker/starter/starter.mjs`, `starter-paths.mjs`, `update-service.mjs` l.1-40, `system-facts.mjs` l.25-36, `starter-socket.mjs` l.68-77.
  - Image: `S/docker/Dockerfile.monorepo` (runtime stage), `entrypoint.sh`.
  - Checker: the repository's module-cycle checker `scripts/module-cycles/dependency-graph.mjs` (folder rule) and `source-index.mjs` (root `autobyteus-web`).
  - SR-010 readers of the bundle:
    - `W/electron/server/baseServerManager.ts` l.135-155 and 298;
    - `W/electron/server/services/AppDataService.ts` l.63-195;
    - `W/scripts/prepare-server-dispatch.mjs` l.27-33, `W/scripts/lib/npm-before.mjs`;
    - `W/build/scripts/build.ts` l.247-249 and 450-460;
    - `.github/workflows/release-desktop.yml` l.579-600 (the Linux ARM64 job) and l.611-648 (the Windows job);
    - `autobyteus-application-devkit/src/engine/autobyteus-installation.ts` l.60-205;
    - `DESIGN.md` l.118-136.
  - External: GitHub's "About releases" (the size limit for one release asset).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: The change adds new desktop owners and a new first-start sequence. It adds a security boundary (what the Linux may see of Windows), a new published release artifact, and the node's lifecycle on Windows.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Round 11: SR-030 Resolution Review (ARCH-REV-011)

- Trigger: SR-030 @ `804f5292d2`, answering ARCH-REV-010's AR-024 (Medium) and AR-025 (Low) in DS-B2 step 0. Nothing else in the design changed. `origin/personal` is still 15 commits ahead, all autobyteus-98, none in Part B's files.

| ID | Resolution in SR-030 | Verified against | Status |
| --- | --- | --- | --- |
| AR-024 | A listening row is recognized by fields alone: `TCP`, local address ending in `:<port>`, foreign `0.0.0.0:0` / `[::]:0`, pid from the last column; the state word is never read. `tasklist`: first CSV field only; WSL images compared case-insensitively; 5 s limit per read. Failure rule: a failed or timed-out `netstat` read is logged and counts as nothing found (the Linux decides); an unreadable image is a foreign holder named by pid. Tests: `ABHÖREN`, established/`TIME_WAIT` rows, a CSV-less `tasklist` answer, a failed or timed-out read. | Windows prints those foreign addresses only for listening sockets, and the protocol, the addresses and the pid columns are not localized; `tasklist`'s `/FI "PID eq"` filter and CSV image field are not either. The walk of round 10's case (a German PC, another program on 42817) now refuses at once with the program named, as the base did. The failure rule falls back to the guest's bind probe, the same path step 0 already uses for what it cannot see. | Resolved |
| AR-025 | The refusal is `PortConflictError` with `PortConflictDiagnostic` (`kind`, port, `owners [{pid, executable?}]`, `inspection: 'available'`, `observedAt`); `windowsPortHolder.ts` returns owners in that shape and imports nothing from `electron/server`; `WindowsServerManager` raises the error; `portOwnerInspector.ts` stays darwin/linux. | `backendPortAvailability.ts`, `types/serverStatus.ts`, `portOwnerInspector.ts`; the only new edge stays `electron/server` → `electron/windows`. | Resolved |

- No new finding. Residual risks, accepted (not findings):
  - a failed `netstat` read together with a real Windows holder, under NAT, leaves the window on Starting with the `takingLonger` note (two faults at once; the Solution Designer accepts it in SR-030's message; the spec does not yet record it);
  - a holder that exits between the `netstat` and `tasklist` reads is refused by pid only; Restart Server then succeeds.

## Round 10: SR-029 Resolution Review (ARCH-REV-010)

- Trigger: SR-029 @ `69453a66e6`, answering code review CRR-013's Design Impact findings CR-17 (the desktop's Windows bind preflight refuses a WSL node's restart after the mirrored switch) and CR-18 (`closeAllConnections()` leaves the window's WebSockets open; the Windows screen shows no slow-start notice). Also checked since round 9: SR-027 (IR-011: DS-B12 part 1 names every transport, no `Connection: close`, `portFreeMs`'s owner) and SR-028 (DEC-026, an evidence decision). Classification Large / High, unchanged; requirements unchanged; copy under DEC-009.
- Evidence checked:
  - `W/electron/server/baseServerManager.ts` l.76-81 (`waitForPortToBeFree`, 5 s on win32), l.123-135 (`startAttempt`: `prepareStart`, then the port check, then the launch), l.47 (`startupWarningAfterMs` 100 s, not a deadline), l.440-452 (`startup-delayed`);
  - `W/electron/server/backendPortAvailability.ts` (`PortConflictError`, "Backend port {port} is in use"; the exclusive binds; `inspectPortOwner` after the wait);
  - `W/electron/server/portOwnerInspector.ts` (the existing owner of "who listens on port P": `lsof` on darwin/linux, `inspection: 'unavailable'` elsewhere) and `W/types/serverStatus.ts` (`PortConflictDiagnostic`: `owners {pid, executable}`, `inspection`);
  - `W/electron/server/windowsServerManager.ts` imports (`../windows/wslHost`, `../windows/windowsSharedFolders` as types); `W/electron/windows/*.ts` import nothing from `../server`;
  - `W/electron/server/serverStatusManager.ts` l.32-36 and `W/stores/serverStore.ts` l.83-92, 320-328 (`startup-delayed` reaches the window only as `statusMessage` during STARTING/RESTARTING; nothing else sets it);
  - `W/components/windowsSetup/WindowsSetup.vue` (`line`: `restartingWsl` / `restarting` / `starting`; no status message shown), `W/localization/messages/en/windowsSetup.ts` l.110;
  - `S/docker/starter/starter-paths.mjs` l.29 (`portFreeMs` 30 s / 150 s today), `server-supervisor.mjs` l.104-117;
  - CRR-013 CR-17, CR-18 (`code-review-report.md`); `netstat`'s state column is localized on non-English Windows ("ABHÖREN"/"LAUSCHEND" for `LISTENING` on German Windows; [Microsoft netstat (de)](https://learn.microsoft.com/de-de/previous-versions/windows/it-pro/windows-xp/bb490947(v=technet.10)), [windows-faq.de](https://www.windows-faq.de/2026/09/20/welches-programm-belegt-welchen-port/), [administrator.de](https://administrator.de/forum/netstat-automatisiert-auswerten-351543.html)); REQ-B9 (Windows 11 on x64, no display-language limit).

| ID | Resolution in SR-029 / SR-027 | Verified against | Status |
| --- | --- | --- | --- |
| AR-023 | DS-B12 part 1 names `defaultSession`, the `NODE_REQUEST_PARTITION` session and one owned keep-alive agent used by C1's client, the `axios` health checks and the private-network proxy's polling; no `Connection: close`, with the reason; B.5 lists the files. | DS-B12 part 1; B.5; CRR-012 (`windowsServerManager.ts:40-65, 186-216`) | Resolved |
| CR-17 | DS-B2 step 0: `WindowsServerManager` overrides `waitForPortToBeFree`; "busy" = a non-WSL Windows program listening on the port (`netstat -ano -p TCP/TCPv6`, `tasklist`); WSL's own excluded; a program found → the existing "Backend port {port} is in use" with name and pid; nothing found → the guest's bind probe decides; every start path, NAT and mirrored; new `electron/windows/windowsPortHolder.ts`. | The owner is right: the Linux owns the port, so the desktop asks only "does a Windows program hold it", and the guest's bind probe owns the rest. The order holds (`prepareStart`'s start rule runs first, l.126-131). Under NAT a still-running Linux's `wslrelay.exe` is excluded, and the start rule stops a healthy one first. The new edge `electron/server/windowsServerManager` → `electron/windows/windowsPortHolder` follows existing ones and closes no cycle. **But the rule keys on the word `LISTENING`, which `netstat` localizes, and leaves a failed read undecided (AR-024); the reuse of the existing port-conflict contract is not named (AR-025).** | Open (AR-024, AR-025) |
| CR-18 | The node closes the window's WebSockets; the switch's ~120 s `TIME_WAIT` is accepted once per PC (RFC 6455 §7.1.1: a client close still lets the server close TCP first); WSL bound 300 s (Windows' maximum `TcpTimedWaitDelay`); `WindowsSetup.vue` shows `restartingWslNote` during `restart-wsl` and `takingLonger` after `startup-delayed`. | The acceptance is a product-visible wait inside DEC-009's copy delegation and the switch is user-initiated and rare. The 300 s bound fits: the desktop has no start deadline (`startupWarningAfterMs` 100 s is informational; `gracefulShutdownTimeoutMs` is the stop's). `startup-delayed` already reaches the window as `serverStore.statusMessage`, so the note needs no new IPC. | Resolved |

- **AR-024 (Medium, category 11).** The Windows listener rule reads the localized state word, and does not say what a failed `netstat`/`tasklist` read means. See Findings.
- **AR-025 (Low, category 5).** Name the existing `PortConflictError` / `PortConflictDiagnostic` as the refusal's contract, and the holder's imports. See Findings.

## Round 9: SR-026 Resolution Review (ARCH-REV-009)

- Trigger: SR-026 @ `9b5e510031`, answering code review CRR-011's Design Impact finding CR-15 (the starter read an unanswered SYN as a free port, so in mirrored mode the server's bind failed while Windows still held the port). P-36 measures CRR-011's Hold (a)–(d). CR-16 is an implementation Local Fix; DS-B5 now states its rule. The design is reviewed from round 8 (`fcf137d2da`), which includes IR-010's B.5 alignment. The base is merged, 0 commits behind.
- Evidence checked:
  - the starter: `S/docker/starter/server-process.mjs` l.78-86 (`portInUse`: a connect to `127.0.0.1` with CR-14's 1 s timeout read as free); `server-supervisor.mjs` `#waitForFreePort`;
  - the desktop's transports to the node:
    - the window, on `session.defaultSession`;
    - the main process's node requests: `nodeRequestFetch` through Chromium on its own in-memory session `NODE_REQUEST_PARTITION` (`desktopPrivateNetwork.ts:15-18`), used by `nodeUpdateClient`, `nodeConnectService` and `electronApplication`;
    - the health checks: `axios` in `baseServerManager.ts:222` and `HealthChecker.ts:29`, on Node's HTTP agent, which keeps connections alive by default in the Node of Electron 42;
  - `baseServerManager.waitForServerReady` (a slow-start warning, no failing timeout, so the starter's 150 s wait fits);
  - P-36 (`evidence/P-36-probe1.log`, `P-36-probe2.log`); CRR-011 CR-15 and CR-16.

| ID | Resolution in SR-026 | Verified against | Status |
| --- | --- | --- | --- |
| CR-15 | Two owners. **(1) The desktop releases its connections** before DS-B5 step 1 and again after the stop, on every path (Quit, Restart, `restart-wsl`, the start rule), so a relay's `FIN_WAIT_2`/`TIME_WAIT` does not land on the node's port (P-36 probe 2). **(2) The starter's "port free" is a bind probe** of the server's own host and port: `EADDRINUSE` retries every 250 ms, other errors end the wait, and no timeout means free. The bound is 30 s, and 150 s on a WSL node (P-36: `TIME_WAIT` 110-124 s). At the bound, the existing failure path. No new text. | The bind probe tests the same operation the server must do (Node sets the same socket options for both), so it is right on every starter node. P-36 (a) shows it sees the Windows-side entries. A Docker node's real busy port still waits, then fails as before. Part (2) bounds the outcome whatever part (1) misses. | Resolved (part 1's list of transports: AR-023) |
| CR-16 (rule) | DS-B5: `stop()` runs for any hold this manager launched whose stop it has not requested, even after the held process exited; nothing launched means no call; a healthy stop is never forced. | DS-B5 | Resolved (the code is CR-16's Local Fix) |
| AR-022 | B.4, B.5's core and web lists, "Left alone" and the escalation trigger now record DS-B3a's gated change. | B.4 l.184, B.5, l.172 | Resolved |

- **AR-023 (Low, category 11).** Part (1) closes `session.defaultSession` only, but the main process reaches the node through two other transports. See Findings.

## Round 8: SR-025 Resolution Review (ARCH-REV-008)

- Trigger: SR-025 @ `fcf137d2da`, answering code review CRR-009's Design Impact finding CR-13 (a failed AutoByteus-Shared mount shown as "always shared"; the node's own `mkdir` making it permanent). It also corrects DS-B5's premise for CR-12. CR-12 and CR-14 are implementation Local Fixes.
- Reviewed cumulatively from round 7 (`118ffd042b`). That includes:
  - SR-022: the fallback card's copy; AR-018 and AR-021 fixed;
  - SR-023 and SR-024: evidence decisions DEC-024 and DEC-025, within the founder's delegation.
- The base is 1 commit ahead (`origin/personal`).
- Evidence checked:
  - `S/src/computers/shared-folders.ts`:
    - `view()` l.93-111;
    - `ensureSharedRoot()` l.310-313, which runs `mkdir` as the node's user;
    - its five callers: l.96 `view`, l.185 `hostFolders`, l.204 the resolve path, l.228 a kept computer's start, l.331 `refuseNested` on Add;
  - `computer-folders.ts` (`sharedRootPath`, not edited);
  - web readers of `sharedRoot`: `sharedFoldersStore.ts`, `SharedFoldersPanel.vue`, `ComputerDialogs.vue`, `computersClient.ts`;
  - CRR-009 CR-12/CR-13 and P-35.

| ID | Resolution in SR-025 | Verified against | Status |
| --- | --- | --- | --- |
| CR-13 | **Who makes the mount point:** only `autobyteus-wsl-start`, as root 0755. **Making the name right** acts on the name, never through it: a root 0755 empty folder is kept; another owner's empty folder is removed with `rmdir`; anything else is moved aside with `mv -nT` (a rename, so a link stays a link), reported, nothing deleted; a race meets the existing pinned check. **Presence:** a new core field `sharedRoot.missing` (DS-B3a). On a node with `AUTOBYTEUS_SHARED_ROOT_FROM_HOST=1`, core never makes the folder, and the root is present only when it is a real folder that is exactly a mount point in `/proc/self/mountinfo`. A missing root is not offered to computers. Mac and Linux are unchanged. **Display and recovery:** the Missing pill, "not shared right now", and the Restart hint; Restart runs the script again. Tests for the planted link, `vncuser`'s empty folder, a folder with files, and a drvfs failure, in the script, core, the row and on the PC. | Root does not follow the name. The parent is `vncuser`'s, but `/home` is root's, so the parent cannot be swapped. A `vncuser`-made folder reads as `missing` (it is not a mount point), and the next start replaces it, so even a stray `mkdir` cannot make the failure permanent. The field is additive. | Resolved |
| CR-12 (premise) | DS-B5 step 1: after supervisord, `--stop` sends SIGTERM to every uid-1000 process left, waits 5 s, then sends SIGKILL. `--start` does the same before supervisord. Quit no longer relies on P-23 alone (P-35). A clean stop never uses `wsl --terminate`. | P-35; by uid, so no path is followed (AR-019-safe). Kept computers are stopped by the node's shutdown first. | Resolved (the code is CR-12's Local Fix) |
| AR-018 | Kind `embedded` only; C-W5 get-info's example and readers. | DS-B12, C-W5 | Resolved |
| AR-021 | B.5 names `starter.mjs`. | B.5 l.223 | Resolved |

- **AR-022 (Low, category 9).** DS-B3a edits core's `computers/` and the composition, but B.4, B.5 and the escalation trigger still say core's computer path is left alone. See Findings.

## Round 7: SR-021 Resolution Review (ARCH-REV-007)

- Trigger: SR-021 @ `118ffd042b`, answering code review CRR-005's Design Impact findings CR-9 and CR-10 from API-REV-005 on the real PC. CR-8 is an implementation Local Fix and is not reviewed here. The design is reviewed cumulatively from round 6 (`1bb57fcd40`). That includes SR-017…SR-020, which change the requirements (DEC-021 setup checks, DEC-022 evidence, DEC-023 environments), are approved, and were not sent here before:
  - B.12 item 6 (the failure screens);
  - `restartNow`;
  - C-W4's `e2e` profile;
  - `wslConfigNewerThanVm`;
  - the text-box drop;
  - the signing-code trust entry.
- Base: `origin/personal` is 2 commits ahead (`6bcf695aef` bumps the workspace release version to 1.5.16; `f711865e43` is 820's release docs). No code the design cites changed. Delivery must take the version bump into account for the beta (DEC-016).
- Evidence checked:
  - CR-9: P-34; `S/docker/open-vnc-browser-url.sh` (`env … BROWSER= /usr/bin/xdg-open`, with no debugging flag); `S/src/computers/computer-readiness.ts:5` (the only reader of 9222 is *inside a computer*, through `docker exec`, so the node's own Linux needs no Chromium on 9222); `S/docker/wsl/Dockerfile.wsl:20` (`desktop-wsl.conf` built there);
  - CR-10:
    - `W/components/settings/ExtensionsManager.vue` l.45-48;
    - `W/components/settings/sharedFolders/ComputerEnginePanels.vue` (808's DEC-034: panels only with the engine on);
    - `S/src/computers/shared-folders.ts` l.93-111 (`view()` works with `engine.applied()` null; add, access and remove do not call the engine);
    - `S/src/api/rest/shared-folders.ts` (not gated on the engine);
    - `S/src/compositions/computer-composition.ts` l.56-61.

| ID | Resolution in SR-021 | Verified against | Status |
| --- | --- | --- | --- |
| CR-9 | `desktop-wsl.conf` is built from an allowlist (dbus, tigervnc with `start-vnc-wsl.sh`, xfce, fcitx, disable_screensaver, copyq), and the build fails on a missing or extra program. `chrome` (9222), `socat` (9223) and `websockify` (6080) are left out. The sign-in browser opens on demand through `xdg-open` and `chromium.desktop` with no debugging port. `check-archive.sh` checks the program set and, after a sign-in page opens, that the only TCP listeners are the server's own on `127.0.0.1`. The wall and AC-B14 are restated. | P-34; `open-vnc-browser-url.sh`; `computer-readiness.ts` (9222 is a computer's, not the node's); C-W1, DS-B2 wall, AC-B14 | Resolved |
| CR-10 | In the Windows own window, `ExtensionsManager.vue` always has the Computer Engine card: the catalog's entry, or `windowsEngineCardFallback` (`notAvailable`, no install). The card shows Your AutoByteus's row and Shared folders whatever the engine's state. Computers stay with an installed, turned-on engine. Other windows and platforms are unchanged. | Core's Shared folders work without an engine (`view()` with `applied()` null; routes not gated). DS-B10 step 3's two cases. Tests are listed for both window kinds. | Resolved |
| AR-018 | Left for implementation (round 4). | — | Open (Low) |

- SR-017…SR-020, checked for structure only (the requirements are approved):
  - `restartNow` is accepted only in `RESTART_PENDING`, by the user's click, with no elevation;
  - the `e2e` profile takes its distribution name from one place (`windowsDistribution(profile)`), and a test guards it;
  - `wslConfigNewerThanVm` compares the file's time with the VM's start (all WSL 2 Linux share one VM kernel), so nothing is remembered;
  - the text-box drop reuses `ContextFilePathInputArea`'s upload;
  - the signing-code trust entry follows that file's rule.
  
  No ownership, dependency or interface problem.
- **AR-021 (Low, category 9).** B.5 still says "`cli.mjs` or `starter.mjs`" for the starter's flag (l.223), against DS-B2's corrected text (AR-020). The code already has it in `starter.mjs`, so only the line is stale.

## Round 6: SR-016 Resolution Review (ARCH-REV-006)

- Trigger: SR-016 @ `1bb57fcd40`, re-review of ARCH-REV-005's AR-019 and AR-020. It adds P-33. The base is still 1 commit ahead (`de78c96233`, `TESTING.md` only).

| ID | Resolution in SR-016 | Verified against | Status |
| --- | --- | --- | --- |
| AR-019 part 1 | The detach step acts only on `/mnt/[a-z]` (C-W3's drive folders) and the AutoByteus-Shared mount point. It unmounts only mounts at or under those paths and removes empty folders with `find /mnt/[a-z] -xdev -mindepth 1 …`. `/mnt/wsl` and `/mnt/wslg` are never touched. It sets each `/mnt/[a-z]` to root 0755 at each start. | P-33 (both shared mounts exist with automount off; `/mnt/c` and `/mnt/d` were 0777); DS-B2; B.13 checks with scripted `/mnt/wsl` and `/mnt/wslg` | Resolved |
| AR-019 part 2 | `starter.pid` is in `/run/autobyteus-root` (root 0700, made at each start; `/run` is root's, so `vncuser` cannot create or replace it). It is written as a new file without following links and renamed into place. `--stop` signals only a pid that is still the starter (exe, entry, uid), else it goes to supervisord. | DS-B2, DS-B5; B.13 (a planted link is not followed; a non-starter pid is not signalled) | Resolved |
| AR-020 | The flag is in `starter.mjs`, through a small entry that reads and deletes the variable and then imports the starter dynamically. The "crash restart" is dropped. The positive check covers first start, switch and rollback. | DS-B2, B.13; `starter.mjs`, `cli.mjs` | Resolved |
| AR-018 | Left for implementation (round 4). | — | Open (Low) |

- If the pid check fails, `--stop` skips the starter. The held process then ends through DS-B5's 150 s timeout and `wsl --terminate`. That is an outcome already decided, and it is reached only in an abnormal state.
- No other section changed. The rest of the package stands as reviewed in rounds 4 and 5.

## Round 5: SR-015 Resolution Review (ARCH-REV-005)

- Trigger: SR-015 @ `3b7664c186`, the Solution Designer's answer to implementation's IR-004 Design Impact (IR4-F1…F4, `implementation-handoff.md`, IMP-15 at `e9df46a136`). SR-014 (B.12 item 5, the UI walk) is included. The requirements are unchanged.
- Base: `origin/personal` is now 1 commit ahead (`de78c96233`, `TESTING.md` only: "require complete impact analysis before selecting tests"). No code the design cites changed. The implementation should merge it and follow the new TESTING.md.
- Evidence checked:
  - `S/docker/starter/starter.mjs` l.1-30 (the entry and boot order; "a server exit … ends the starter with the server's exit code (supervisord starts it again)");
  - `S/docker/starter/cli.mjs` (the host command, a socket client, not the entry);
  - `S/docker/starter/server-supervisor.mjs` in full (`start()` spawns with `{ ...process.env, AUTOBYTEUS_STARTER_SOCKET }`; supervising mode has no server restart);
  - `AUTOBYTEUS_RELEASE_VERSION` readers: `computers/computer-images.ts:33` and `node-update/node-update-routes.ts:11-12, 40` (`embeddedVersion`, used only without a starter). `Dockerfile.monorepo` does not set it;
  - `W/stores/phoneAccessStore.ts` l.169-185 (`recognizeNodeKind` input);
  - DS-B2's prepare list: `/run/autobyteus` is "owned by `vncuser`, mode 0700";
  - WSL's `/mnt/wsl`: a shared space whose mounts are visible in every distribution (since build 19018). Docker Desktop bind-mounts through it, and `wsl --mount` attaches disks under it.

### Prior and implementation findings

| ID | Resolution in SR-015 | Verified against | Status |
| --- | --- | --- | --- |
| IR4-F1 | The credential goes on the held process's stdin (P-32), read by the shell's `read` into an unexported variable. supervisord gets an environment built from a fixed list and runs the desktop only. The script `exec`s the starter through `setpriv` as `vncuser`, with the credential in the starter's environment alone. With the new flag, the starter takes it out of `process.env` at entry and adds it only to the server's spawn environment, so `tar` and the self-check never get it. B.13 has negative and positive checks. The same-user `/proc` residual is FU-792-07, the same on every platform's embedded node. | `server-supervisor.mjs` `start()`; `self-check.mjs` l.54 and `package-store.mjs` l.92 (IR-004 code read); P-32 | Resolved. Two writing points are in AR-020. The pid file is in AR-019 |
| IR4-F2 | C-W2 narrows first and widens last, so it is never wider than core's list. I walked every step boundary of Add, To read-only, To read-write and Remove, and the invariant holds at each one. The load check only narrows core. A failed share removes the folders it made. The start detaches an earlier session's mounts. | DS-B3; `computer-composition.ts:92` (core's remove cannot be undone, so it comes after the narrowing) | Resolved in order and outcomes. The detach step's scope is AR-019 |
| IR4-F3 | `server-supervisor.start()` sets `AUTOBYTEUS_RELEASE_VERSION=<serverPackage.version>`. The starter is the one owner of which package runs, so the value is right after a switch, a rollback and Continue. On Docker nodes it has no reader: `computerNodeImage` is not reached in a container, and `embeddedVersion` is read only without a starter. | `computer-images.ts:30-35`; `node-update-routes.ts:11-40`; `server-supervisor.mjs` (`serverPackage` is known in `start()`) | Resolved |
| IR4-F4 | On Windows, `this-computer:addresses` (C-W5; `electronApplication` → `phoneAccessStore`) gives `recognizeNodeKind` the PC's own addresses. The ways still come from Your AutoByteus's facts. Remote stays remote, and nothing is advertised. | `phoneAccessStore.ts` l.169-185; B.13 controls (loopback, LAN, Tailscale, a real remote) | Resolved |
| AR-018 | Left for implementation, as set in round 4. | — | Open (Low) |
| SR-014 | B.12 item 5: the own-window condition (`isEmbeddedWindow && !nodeSharesThisComputer`, which `ComputersManager.vue` already uses), "The update didn't finish", and full Windows paths. | B.12, DS-B4 | Consistent |

### New in round 5

- **AR-019 (Medium, categories 4 and 5).** The root start script acts on paths it does not own:
  - the start's sweep covers all of `/mnt`, including WSL's shared `/mnt/wsl`;
  - root writes the starter's pid file into `vncuser`'s own `/run/autobyteus`, and later trusts it.
  
  See Findings.
- **AR-020 (Low, category 9).** The starter's entry is named "`cli.mjs` or `starter.mjs`", and "a crash restart" is listed among the starter's server starts. See Findings.
- No new cross-folder import. `this-computer:addresses` is one C-W5 channel. The starter change is additive, behind a flag Docker nodes never pass.

## Round 4: SR-013 Resolution Review (ARCH-REV-004)

- Trigger: SR-013 @ `ec40df59a9` (commits `0e4f624af8`, `ec40df59a9`), re-review after ARCH-REV-003. It adds P-31, DEC-020 (the Solution Designer, under the founder's quoted delegation), the founder's choice in DEC-019 that the user runs the steps, and the rewritten DS-B12. The base is unchanged (0 commits behind).
- Evidence checked:
  - `S/docker/starter/starter.mjs:131` (`host: env.AUTOBYTEUS_BIND_HOST || '0.0.0.0'`): the script's export reaches the server through supervisord's inherited environment, since `server-wsl.conf` does not set it. The starter stays unchanged;
  - the named files exist: `W/components/settings/phone/PhonesPanel.vue`, `W/components/settings/nodes/LocalNetworkVisibility.vue`, `LocalAllowPrompt.vue`; `phoneAccessStore.ts` l.138 and 234 (`wifiAllowOffer`, `readinessFromChecks`);
  - import edges between `components/settings/nodes` and `components/settings/phone`: none today in either direction, so a link from the nodes cards to `WslNetworkSetupCard` adds no reciprocal pair;
  - C-W5's two rows (`your-autobyteus:get-info`, `your-autobyteus:restart-wsl`).

### Prior findings

| ID | Round-3 severity | Resolution in SR-013 | Verified against | Status |
| --- | --- | --- | --- | --- |
| AR-015 | Medium | The running mode has one owner: `autobyteus-wsl-start` reads `wslinfo --networking-mode` (P-31) and exports the bind host and `AUTOBYTEUS_WSL_NETWORKING`. Anything other than `mirrored`, including no answer, is NAT on `127.0.0.1`. `.wslconfig` only feeds `wslNetworkingRequested` for the "Saved. WSL needs a restart" line. B.13 separates the two facts. AC-B15 covers saved-but-not-restarted. | DS-B2 (the prepare list; step 3 no longer passes the two variables), DS-B12, B.13, P-31, `starter.mjs:131` | Resolved |
| AR-016 | Medium | 1) `NodeNetwork.wslNetworking`, written by `node-network-service` from the variable, `null` elsewhere. 2) For `mirrored`, `phoneConnectionWays.ts` counts `local_network` as ready when it is reported and allowed; when it is not allowed, `wifiAllowOffer` offers Allow without a probe, through today's `PUT`. 3) `your-autobyteus:restart-wsl`: confirm → DS-B5 stop → `wsl --shutdown` → DS-B2, with three failure codes. 4) Every reader and component is named, with the NAT behaviour of each. | B.5, C-W5, DS-B12, B.14 tests | Resolved (one scope detail in AR-018) |
| AR-017 | Medium (Requirement Gap) | DEC-020: a `local_container` node on the PC gets the same setup card in NAT and the PC's real addresses in mirrored mode. Decided by the Solution Designer under the founder's quoted delegation, within DEC-019's "configuration first". | DEC-020, DS-B12, AC-B15 | Resolved |

### New in round 4

- **AR-018 (Low, category 11).** Two places are written imprecisely. Fix them in passing; see Findings.
- The design's walk holds:
  - NAT → the card;
  - saved, not restarted → the card's restart line;
  - restarted, still NAT → "Windows did not turn on mirrored networking";
  - mirrored, not allowed → Allow, then the QR code;
  - mirrored, allowed → the QR code, with "check the firewall step" in the help;
  - a Docker node → the same card, or the real addresses.
- No new cross-folder edge. Core's two changes are additive, keyed on variables only the WSL layer sets.

## Round 3: SR-012 Resolution Review (ARCH-REV-003)

- Trigger: SR-012 @ `d6f885f37f` (commits `076ec21f40`, `bad118e8f2`, `d6f885f37f`), re-review after ARCH-REV-002. It adds DEC-019 (the founder: phones and other computers through configuration, WSL's mirrored networking plus one Hyper-V firewall rule), UC-B12, REQ-B14, AC-B15, P-30 and DS-B12, plus a third additive core branch (`node-network-service.ts`, `AUTOBYTEUS_WSL_NETWORKING=nat`).
- The base is unchanged (0 commits behind), so the earlier code reading and the checker rule carry over.
- Evidence checked:
  - `S/src/remote-access/services/node-network-service.ts` in full (the container branch l.120-134; `getTailscaleServe` l.158; `readAdmissionFacts` l.165-182);
  - `W/stores/phoneAccessStore.ts` l.140-235 (`readNetworkFacts`, the `local_container` host facts from the embedded node l.170-182, `checkAddresses` through `probeNodeIdentity`);
  - `W/utils/phoneAccess/phoneConnectionWays.ts` in full (`recognizeNodeKind`, `composeConnectionWays`, `readinessFromChecks`, `blockedReason`, `wifiAllowOffer`);
  - `W/stores/privateNetworkNodesStore.ts` l.82-162, 298-320 (the second reader of `/remote-access/network`; local-network visibility and the allow);
  - `S/src/private-network/local-network-announcer.ts`, `local-network-browser.ts` (mDNS through Bonjour);
  - `scripts/public/docker/autobyteus-docker.d/powershell/ContainerConfig.ps1` l.18-73 and `Commands.ps1` l.131-174 (Windows Docker nodes publish on `127.0.0.1` and this computer's Tailscale address, and with `--allow-local-network` on its LAN address);
  - `W/electron/server/backendPortAvailability.ts` l.9, `baseServerManager.ts:433` (the port is fixed; a conflict is an error);
  - C-W5 (design l.316-334);
  - external: Microsoft's WSL networking page (mirrored mode from Windows 11 22H2); `wslinfo --networking-mode` inside a WSL 2 Linux prints `nat` or `mirrored`; WSL falls back to NAT with "Mirrored networking mode is not supported" on builds without the feature (microsoft/WSL issues).

### Prior findings

| ID | Round-2 severity | Resolution in SR-012 | Verified against | Status |
| --- | --- | --- | --- | --- |
| AR-013 | High | DEC-019 (the founder's word) decides the product question: configuration, not code. The app shows the steps and never writes the setting or the rule. Mirrored mode makes the node see the PC's real interfaces, so today's Phone access, pairing and admission apply. P-30 shows a device on the Wi-Fi reaching the node. | DEC-019, REQ-B14, AC-B15, P-30; `node-network-service.ts` reads `os.networkInterfaces()` (l.66), so with mirrored interfaces its facts are the PC's | Resolved as a requirement. The design of the answer has three new findings: AR-015, AR-016, AR-017 |
| AR-014 | Low | DS-B2 runs `/usr/local/bin/supervisord`; B.5 names `stores/sharedFoldersStore.ts` (l.112, l.126) as the owner that branches to `windowsSharedFoldersStore` | design l.209, DS-B2 | Resolved |
| Note 1 | — | DS-B5: `WindowsServerManager`'s graceful-stop time is 150 s, and the quit path waits for it | DS-B5 step 2 | Taken |
| Note 2 | — | DS-B2 step 1: the start rule is in `prepareStart()`, before `waitForPortToBeFree` | DS-B2 | Taken |
| Note 3 | — | C-W1: `tar --delete .dockerenv`; the proof is the archive's listing | C-W1 step 2 | Taken |
| Note 4 | — | B.9: `pickFolderPath` returns `{ path } \| { refused: 'NOT_SHARED', windowsPath } \| null`, and each caller shows the line | B.9 table | Taken |

### New in round 3

- **The direction passes.** Reading the user's networking mode, binding by it, and leaving the setting and the firewall to the user (with the app's steps) is the smallest answer to AR-013. It adds no networking code, and core's change is one additive branch beside the container branch, keyed on an environment variable only the WSL start sets. The fixed port holds (`assertBackendPortAvailable`), so one firewall rule stays valid. No new import edge crosses folders; the module-cycle rule is unaffected.
- **AR-015 (Medium, categories 3 and 5).** The mode is read from `.wslconfig`, which is the requested setting, not the running WSL's mode. When they differ, the node reports WSL's `172.x` addresses as the local network, which REQ-B14 forbids. See Findings.
- **AR-016 (Medium, categories 2, 7 and 11).** The Windows panels' rules are left to implementation: how the renderer knows NAT from mirrored, the local-network readiness and its first-time allow when the PC cannot probe its own address, the "Restart AutoByteus" action's channel and order, and the readers of the network report. See Findings.
- **AR-017 (Medium, category 1, Requirement Gap).** Phone access for a Docker node on the same Windows PC takes this computer's facts from the embedded node. With the embedded node in WSL NAT, it reports nothing, so a Windows Docker node's Tailscale way, which works today, is lost. Neither the requirements nor the design list this. See Findings.

## Round 2: SR-011 Resolution Review (ARCH-REV-002)

- Trigger: SR-011 @ `2500a020fe`, re-review requested after ARCH-REV-001. It adds:
  - DEC-016 (a beta release from this ticket);
  - DEC-017 (the window's same-computer features, decided by the Solution Designer within the founder's direction and UI delegation, with the founder informed);
  - DEC-018 (the founder: Your AutoByteus works like a Docker node, with its own desktop, and agents browse in computers);
  - UC-B10, UC-B11, REQ-B12, REQ-B13, AC-B13 and AC-B14.
- The base is unchanged (`origin/personal` is 0 commits ahead), so round 1's code reading and checker rule carry over.
- Evidence checked:
  - the investigation notes' round 3 (P-25…P-29);
  - code opened at the cited lines:
    - `node-desktop-availability.ts`, and `desktop-stream.ts` l.5 and 78;
    - the `DesktopTarget` readers: only `DesktopStream` reads `host` and `port`; `computer-manager.ts:286`, `application-computer-service.ts:8` and `api/websocket/node-desktop.ts:40` only pass the target on;
    - `W/types/extensions.ts:26` (`notAvailableReason`);
    - `electronApplication.ts:302, 365` (`get-window-context`, `open-folder`);
    - every caller of `showFolderDialog` and `pickFolderPath`;
    - `nodeUpdateClient.ts` imports, which have no edge back into `electron/server`;
    - `utils/phoneAccess/phoneConnectionWays.ts` l.9-16;
    - `S/src/remote-access/services/node-network-service.ts` l.120-180;
    - `S/src/app.ts:24` (the native embedded node listens on `0.0.0.0`).

### Prior findings

| ID | Round-1 severity | Resolution in SR-011 | Verified against | Status |
| --- | --- | --- | --- | --- |
| AR-001 | High | The new fact `sharesThisComputersFiles` has one owner, the desktop's window context (`nodeSharesThisComputer`). Each consumer is decided (B.9, DEC-017). The browser bridge is not given; agents browse in computers, and sign-ins open in the node's own desktop (DEC-018, the founder's word). Reset is not offered on Windows. | The consumer list matches my search: `fileExplorerContentActions`, `useEventMonitorFilePreview`, the drop and attach consumers, the five folder-picker callers (4 through `pickFolderPath`, plus `ChatWorkspaceMenu.vue:385`) and `ServerLoading`. The approvals are recorded in DEC-017 and DEC-018. | Resolved (one inventory detail in AR-014) |
| AR-002 | High | DS-B10: `useFirstStartEngineInstall` installs once per `freshlySetUp` through the existing `InstallExtension`. "Not available" uses the existing `notAvailableReason`, and a failure shows the card's Try again. | `W/types/extensions.ts:26`, `extensionsStore.install` l.150 | Resolved |
| AR-003 | High | DS-B5: `autobyteus-wsl-start --stop` sends SIGTERM to supervisord, waits up to 150 s for the held process to exit 0, then runs `wsl --terminate`. The start rule stops an old node first. Restart is `stop()` then DS-B2. The IPC stop is removed. | P-27 and P-28 (exit 0 in 3.1 s). The starter's `stopMs` is 120 s, under supervisord's `stopwaitsecs` of 130 s. | Resolved (notes 1 and 2) |
| AR-004 | High | A root prepare step at each start: `/run/autobyteus` and `/run/user/1000`, the packages bind mount, ownership. A real update is proven in validation. | P-26: one mount namespace, the user's session sees the bind mount, and the starter's socket and `/status` answer. `isOwnMount` reads the mount point field (`system-facts.mjs` l.29-36). | Resolved |
| AR-005 | Medium | C-W5: every channel, with request, answer, writer, reader and example. B.5 lists `preload.ts`, the typings, `electronApplication.ts` and the screens. | `get-window-context` exists (`preload.ts:42`, `electronApplication.ts:302`) | Resolved |
| AR-006 | Medium | C-W1 in parts of at most 1.9 GB, each with its SHA-256, plus a whole-archive SHA-256. The description asset is named and its URL is per version. | GitHub's limit is 2 GiB per asset | Resolved |
| AR-007 | Medium | `.dockerenv` is removed at export (P-25 shows it is present). The environment is set in `server-wsl.conf` and the start script; `HOME=/root` and `BROWSER` are decided. `check-archive.sh` verifies the result. | P-25; `runs-in-container.ts` | Resolved (note 3) |
| AR-008 | Medium | The new folder `electron/windows/` imports nothing from `electron/server/`. The composition drives setup → prepare → start, and every edge is listed in B.10. | Checker rule: `server → windows` only. `windows/*` → `electron` (the logger), with no edge from the `electron` root files (`main.ts`, `preload.ts`) into `windows/`. `server → nodeAutoUpdate`, which imports only `../../shared`. No new reciprocal pair. | Resolved |
| AR-009 | Medium | DS-B3 has one owner (`windowsSharedFoldersStore`). The orders narrow the wall first, each failure has its outcome, a busy unmount falls back to `umount -l`, and paths go as argument arrays (`--exec`). | — | Resolved |
| AR-010 | Low | Stale texts fixed. | `requirements-doc.md` meta, REQ-B2, UC-B5, UC-B8, the DEC-015 row; design head | Resolved |
| AR-011 | Medium | `NativeServerManager.prepareStart()` (Mac, Linux); Windows' `prepareStart` does nothing; no native data on Windows. The dispatch's `win32` branch prints and exits. `npm-before` and its spec are removed. The workflow citation is corrected. B.11 holds the inventory. | `baseServerManager.ts` l.135-155; `release-desktop.yml` l.611-648 | Resolved (note 2) |
| AR-012 | Medium | One devkit rule: on `win32`, an installed app and the empty default lookup refuse with the REQ-B11 text; a built server folder works; other platforms are unchanged. | `autobyteus-installation.ts` l.64-86, 160-163, 205 | Resolved |

### New in round 2

- **DS-B11** (a core change, additive): `DesktopTarget` becomes `{host, port} | {path}`. Only `DesktopStream` (l.78) reads its fields, so producers (`ComputerManager`, application computers) are unaffected, and the escalation trigger's "core's computer path unchanged" holds. The node-desktop rule keeps one owner (`resolveNodeDesktop`). Its new branch is keyed on `AUTOBYTEUS_NODE_DESKTOP_SOCKET`, which only `server-wsl.conf` sets. Pass.
- **The wall in DS-B2:**
  - the screen is on a 0600 Unix socket (P-29);
  - the only TCP listener is the server on `127.0.0.1`;
  - `vncuser` has no sudo and cannot mount (P-28);
  - supervisord's control socket is root-only.
  
  Agents run as `vncuser` and can reach their own node's screen socket, as on a Docker node. Pass.
- **AR-013 (new, High, category 1).** Phones and other computers can no longer reach Your AutoByteus. I missed this in round 1. See Findings.
- **AR-014 (new, Low, category 11).** Two places in the design are written wrong. See Findings.

### Implementation notes (not findings)

1. **DS-B5 timing.** `BaseServerManager.gracefulShutdownTimeoutMs` is 20 s (`baseServerManager.ts:51`). `WindowsServerManager` needs its own 150 s for the held process, and the desktop's quit path (`ServerShutdown`) must wait that long.
2. **The start rule.** DS-B2's start rule (an old node still answering) has to run before the base's port wait (`waitForPortToBeFree` in `startAttempt`). Otherwise the port, held by WSL's relay, fails the start first. `WindowsServerManager.prepareStart()` is the natural place, even though B.11 says it "does nothing".
3. **Removing `.dockerenv`.**
   - The member in a `docker export` tar is named `.dockerenv`, not `./.dockerenv`. `tar --delete` needs the exact name.
   - In `check-archive.sh`, the proof is the archive's listing. A container started from the joined archive gets a fresh `/.dockerenv` from Docker itself, so "`runsInContainer()` false in a container" holds only after deleting it there, which proves nothing about the archive. Keep that step only as a unit check of the availability rule.
4. **The folder pickers.** `pickFolderPath` returns `string | null` today. The `NOT_SHARED` refusal needs an answer shape its four callers and `ChatWorkspaceMenu.vue:385` can show, not a silent cancel.

## SR-010 Delta (DEC-015: the Windows app without `resources/server`)

The decision is the founder's (REQ-B11, AC-B12), and its direction is sound: the Windows app never starts that server. DESIGN.md rule 9's third exception allows a deliberate break as a new major devkit version with a plain message, never a silent break, so a refusal on Windows fits it. The SD asked me to check the requirement that implementation lists every reader of the bundle before removing it. That list belongs in the design's removal plan (Principle 17), and the plan as written misses readers and cites wrong lines:

| Reader of the Windows bundle | In the design? | What it does today | Finding |
| --- | --- | --- | --- |
| `BaseServerManager.startAttempt` (`baseServerManager.ts` l.138-155): `getServerRoot()` (abstract, l.298), then on first run `appDataService.initializeFirstRun(serverDir)`, then `validateServerEnvironment(serverDir)` on every start | No. B.11 says only "`WindowsServerManager.getServerRoot` goes", but it is an abstract member the base start sequence calls. | Every start throws "Server environment validation failed" without `dist/app.js` and `prisma/schema.prisma`. | AR-011 |
| `AppDataService.initializeFirstRun` / `validateEnvironment` / `migrateLegacyDatabaseIfNeeded` (l.63-195) | No | On a first run it creates the Windows `~/.autobyteus/server-data`, writes its `.env` and copies a legacy database there. That is the native data folder DEC-013 leaves untouched, and on Windows shape B no node uses it. | AR-011 |
| `scripts/prepare-server-dispatch.mjs` l.27-30 (the `win32` branch runs `prepare-server.mjs`) and `scripts/lib/npm-before.mjs` with its spec (used only by `prepare-server.mjs`) | No | `pnpm prepare-server` on Windows still dispatches to the removed script; `npm-before.mjs` becomes dead code | AR-011 |
| `build/scripts/build.ts` `extraResources` (l.247-249) and the required-server-files check (l.450-460) | Yes (l.247-249, 456) | — | — |
| `.github/workflows/release-desktop.yml`: the design cites "the Windows job … l.579-600" | Wrong lines | l.579-600 are the **Linux ARM64** job's Prisma and packaged-server checks. The Windows job (l.611-648) has no server check. Following the citation removes Linux ARM64's checks (UC-B9). | AR-011 |
| Devkit `standardAutoByteusInstallLocations` (win32 → `%LOCALAPPDATA%\Programs\AutoByteus`, l.160-163) and `installedApp` (l.69-73: "… `dist/index.js` is missing") | Partly | See AR-012: where the REQ-B11 text appears is not decided. | AR-012 |

## Use Cases And Behavior Basis

- Overall Basis Status: `Contradicted`. Three things are missing: the passing-through flows of the embedded window (AR-001), the engine install that REQ-B1 requires at first start (AR-002), and the stop at app quit (AR-003). Each is a row below.
- Approved requirements / intended behavior understood: yes. On Windows 11 x64, AutoByteus runs as an ordinary user in its own WSL Linux, made from the node image (DEC-014). Computers come from the Linux engine (800). The Linux sees only the listed folders (REQ-B3). The window is the user's only AutoByteus (REQ-B1). The node follows the app's version (REQ-B4).
- Relevant existing behavior and evidence confirmed:
  - The Windows desktop starts its node natively. Its graceful stop runs over the Node IPC channel (`windowsServerManager.ts` `requestGracefulStop`, `managedBackendShutdownClient.ts`).
  - The window is bound to `embedded-local`, and the node gets `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1` (`serverRuntimeEnv.ts` l.116).
- Scope guardrail confirmed:
  - In scope: the Windows app's first start, later openings, Your AutoByteus, Shared folders on Windows, uninstall, and computers through 800.
  - Out of scope: Mac/Linux "AutoByteus in Linux", native-data import (DEC-013), ARM, any release.
  - Preserved: Mac and Linux behavior (UC-B9).
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion or use case: `Yes`.
- Remaining material ambiguity: AR-001. Some per-feature choices change what a Windows user sees, for example whether the agents' desktop browser is available. Those need the founder's approval.
- Use cases missing from the design:
  - **Passing-through flows of the embedded window** (UC-B4, REQ-B1: "the window shows it"). Each of them assumes the node shares the desktop's computer:
    - the Files panel and previews read absolute paths as local files;
    - the native folder picker gives workspace roots, skill sources and application roots;
    - composer file drop and attach work by path;
    - the agents' browser bridge is reached on loopback;
    - Reset server data clears the desktop's data folder.
  - **The engine install and enable at first start** (REQ-B1, DEC-004).
  - **The node's stop at app quit** (REQ-B6, AC-B6).
- Statements about existing code the design relies on:
  - "the existing path" for the node update (DS-B4, UC-B3) is false in this Linux (AR-004).
  - "the desktop's start sequence (`electron/main.ts` area)" is the wrong file. The server manager is composed in `W/electron/application/electronApplication.ts:82`; `main.ts` has 67 lines and no start sequence (AR-010).
  - "Computers come from the Linux Computer Engine … as on any Linux node" depends on the archive not looking like a container (AR-007).

| UC ID | UC Status | Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-B1 | New | Fail | Pass | Fail: no engine-install step (AR-002); C-W1 cannot be published as one asset (AR-006) | Needs Correction | AR-002, AR-006 |
| UC-B2 | New | Pass | Pass | Pass | Confirmed | — |
| UC-B3 | New | Pass | Fail: the starter refuses updates here (AR-004) | Fail: DS-B4 | Needs Correction | AR-004 |
| UC-B4 | New | Fail | Pass | Fail: embedded-window flows broken (AR-001) | Needs Correction | AR-001 |
| UC-B5 | New on Windows | Pass | Pass | Fail: DS-B3 order and owner (AR-009) | Needs Correction | AR-009 |
| UC-B6 | New on Windows | Pass | Unclear: `/.dockerenv` (AR-007, MP-1) | Unclear | Needs Correction | AR-007 |
| UC-B7 | New | Pass | Pass | Pass | Confirmed | — |
| UC-B8 | New | Pass | Pass | Pass (the screens' contract is AR-005) | Confirmed | — |
| UC-B9 | Preserved | Pass | Pass | Pass | Confirmed | — |
| (passing through) Files panel, previews, folder pickers, file drop, browser bridge, Reset server data in the embedded window | Passing through | Fail | Pass (code cited in AR-001) | Fail: no spine | Needs Correction | AR-001 |
| (passing through) Stop at app quit, reopen after quit | Passing through (REQ-B6) | Fail | Pass | Fail: no stop spine | Needs Correction | AR-003 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope | Linked | Complete | Consistent | Status / Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `investigation-notes.md` (W/P probes) | Pass | Pass | Pass | Fail: "Design consequences" after W-17 still say "AutoByteus must run in a container", superseded by DEC-014 without a note | Pass | AR-010 |
| `requirements-doc.md` Part B | Pass | Pass | Pass | Fail: REQ-B2 "imported from a pinned … Ubuntu WSL image"; UC-B5 "Edit folders" (removed by B.12); the Recommendation section and DEC-011 describe the container shape; UC-B8 "older than 10 22H2" against REQ-B9; meta "SR-004" | Pass | AR-010 |
| Product design `windows-first-run-792` + B.12 corrections | Pass | Pass | Pass | Pass (corrections recorded, go to Product as a result correction) | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | B.3, B.4 | — |
| Root cause explicit | Pass | new capability; shape B chosen (DEC-014) | — |
| Refactor decision explicit | Fail | The design keeps the `embedded-local` binding and the embedded-node env unchanged. It does not decide how the "same computer" meaning of the embedded window splits from the "own node" meaning, which no longer coincide (AR-001). | AR-001 |
| Supported by design sections | Fail | as above | AR-001 |

## Data Contract Verdict

| Record / Message | Meaning / Writer / Reader | Identity / Lifecycle | Walked, Example | Checked Against Real Dependencies | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-W1 archive description | Pass | Fail: the description asset's own name and URL are not stated | Pass | Fail: GitHub caps each release asset below 2 GiB, and the design's own example is `bytes: 2456789012` (AR-006). The archive's content is not specified as a non-container Linux (AR-007). | Pass | Fail |
| C-W2 Windows shared folders | Pass | Pass | Pass | Pass (W-07/W-08) | Fail: write order against core's list (AR-009) | Pass for the record; the order is AR-009 |
| C-W3 path mapping | Pass | Pass | Pass | Pass (`canBeWritable` allows `/mnt/*`) | Pass | Pass |
| C-W4 setup place | Pass | Pass | Pass | Pass (P-18) | Pass | Pass |
| Desktop ↔ renderer messages (setup steps and progress, UC-B8 reasons, drive choice, later opening and update, the Your AutoByteus row, the shared-folder IPC answers and refusals, Restart) | Fail: none written except the name `windowsSharedFolders.add` | Fail | Fail | N/A | Fail | Fail (AR-005) |
| Node launch environment through `WSLENV` | Fail: lists five names. It does not cover the desktop's runtime overrides (browser bridge URL and token, `electronApplication.ts:420`), and it drops the image's ENV (AR-007). | — | — | Fail (AR-001, AR-007) | — | Fail |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Mac/Linux | Not Affected | Pass | Pass | N/A | Pass | — |
| Windows native `~/.autobyteus/server-data` | Not Affected (DEC-013) | Fail: the desktop's "Reset server data" (`electronApplication.ts:321-324` → `resetAppDataDir`) still targets this folder on Windows | Pass | N/A | Fail | The decision is right; AR-001 must keep it true |
| C-W2 | new, no migration | Pass | Pass | N/A | Pass | — |
| The Linux's `/home/autobyteus/data`, server-packages | node-owned | Pass | Pass | N/A | Pass | the starter's own rules apply (AR-004) |

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade / Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-B1 | Pass | Fail: no engine install (AR-002) | Pass | Pass | Fail: its last steps repeat DS-B2's `mountAll` + start, and `WindowsSetup` drives the server manager (AR-008) | Pass | N/A | Fail |
| DS-B2 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-B3 | Fail | Fail: C-W2 written before core's add, but a failed core step "leaves C-W2 unchanged"; no rule for a failed unmount | Fail: "the renderer" (no named owner) drives the sequence | Pass | Fail | Pass | N/A | Fail (AR-009) |
| DS-B4 | Pass | Fail: the update is refused here (AR-004) | Pass | Pass | Pass | Pass | N/A | Fail |
| DS-B5 | Pass | Fail: "the held process ends, the node stops" has no mechanism (AR-003) | Pass | Pass | Pass | Pass | N/A | Fail |
| DS-B6 | Pass | Unclear (AR-007) | Pass | Pass | Pass | Pass | N/A | Unclear |
| DS-B7 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-B8 | Pass | Pass | Pass | Pass | Pass | Pass | Pass (DS-B1) | Pass |
| DS-B9 | Pass | Fail: "exit → stopped (the Linux idles out 15 s later)" describes the node killed with the Linux; no graceful stop | Pass | Pass | Pass | Pass | Pass (DS-B2, DS-B5) | Fail (AR-003) |
| (missing) the stop at app quit and Restart | — | — | — | — | — | — | — | Fail (AR-003) |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `WslHost` (all `wsl.exe` calls) | Pass | Pass | Pass | Pass | — |
| `WindowsSharedFolders` (only writer of C-W2; IPC only) | Pass | Pass | Pass | Pass | — |
| core `SharedFolders` (REST) | Pass | Pass | Pass | Pass | Only the embedded window shows the panel (`ComputerEnginePanels.vue` l.5), so no other window changes the list in the product |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Node start, health, restart | Pass | Pass: `WindowsServerManager` extends `BaseServerManager` | Pass | Pass | — |
| Node update | Pass | Pass: `nodeUpdateClient` over C1 | N/A | Pass | the starter's preconditions are AR-004 |
| Graceful stop | Fail | Fail: the existing Windows stop is the Node IPC channel, which cannot cross `wsl.exe`; the starter's own SIGTERM stop (`starter.mjs:60, 96-104`) is the existing owner to reach | — | Fail | AR-003 |
| Reading node files in a window that does not share the node's disk | Fail | Fail: the `node-file` route already serves every non-embedded window (`fileExplorerContentActions.ts:36-49`) | — | Fail | AR-001 |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| "a folder is shared, with access": C-W2 versus core's list | `WindowsSharedFolders`, core `SharedFolders` | Separate | Pass. C-W2 is what the Linux and the node's agents may see; core's list is what computers get. A change to computers' access touches core only, and a change to the Windows refusals touches the desktop only. | The two must move in one order (AR-009) |
| Refusal lists | desktop (Windows paths), core (POSIX) | Separate | Pass | — |
| The Linux start sequence (`mountAll` → start) | `WindowsSetup` (DS-B1) and the start path (DS-B2) | not checked | Fail | The same sequence is written twice. It is also the cause of AR-008's cycle. |
| "this window is the node's own" and "the node shares this computer's files and loopback" | one flag, `isEmbeddedWindow` / `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE` | not checked | Fail | One word with two meanings that diverge on Windows (AR-001) |

## Dependency Graph Verdict

Module graph: I did not run the checker, because the new folder does not exist yet. I applied its own rule. It projects each file to its folder at depths 1–3 under the root `autobyteus-web` (`scripts/module-cycles/dependency-graph.mjs` `folderOf`; `source-index.mjs` l.28-29), and `pnpm check:module-cycles` fails on any new reciprocal pair. I applied that rule to the edges in B.10:
- `electron/server/windowsServerManager.ts → electron/server/wsl/wslHost.ts`
- `electron/server/wsl/windowsSetup.ts → electron/server/windowsServerManager.ts`

These two edges make a new reciprocal pair, `electron/server ↔ electron/server/wsl`, at depth 3.

The planned graph is explicit: `Fail`. Edges are missing:
- the composition (`electronApplication.ts`) to `WindowsSetup` and the IPC registration;
- `preload.ts` to the new channels;
- the renderer stores and components;
- `WindowsServerManager → nodeUpdateClient` (DS-B4).

| Common Dependency Break | Added | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Yes | `electron/server ↔ electron/server/wsl` | `WindowsSetup` drives the node start, which belongs to the start path. Make the composition drive `setup → mountAll → start`, so `WindowsSetup` ends at "set up" and imports no server manager (AR-008). | Fail |
| An edge pointing back against a spine | Yes | `windowsSetup → windowsServerManager` | as above | Fail |
| A lower module depending on a higher one | No | — | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | — | — | Pass |
| An unused or missing edge | Yes | missing edges listed above | list them | Fail (AR-008) |

Claims about imports: `N/A`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `WslHost` (`run as root`, `hold node`) | Pass | Pass | Pass | Low | Pass |
| `windowsSharedFolders.add / access / remove` IPC | Pass | Pass | Fail: the answers and refusal shape are not written (AR-005) | Medium | Fail |
| `windowsPaths.linuxPathOf / windowsPathOf` | Pass | Pass | Pass | Low | Pass |

Empty indirection: `Pass`. No forwarding-only layer.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `W/electron/server/wsl/` | Fail | Pass | Fail | Fail | `WindowsSetup` is a first-start sequence, not a server-process mechanism. Its placement under `server/` is what makes the pair (AR-008). |
| `S/docker/wsl/` (the archive layer) | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Windows refusal list against 808's credential names | Pass | Pass | Pass | Pass | Windows names, a separate subject |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core/Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| C-W1 | Pass | Pass | Pass | N/A | Pass | — |
| C-W2 | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers: `Fail`. The consumers of `isEmbeddedWindow` and of `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE` are not listed (AR-001).

Vocabulary: `Fail`. "Embedded" means both "own node" and "same computer" (AR-001).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `wslHost.ts`, `wslArchive.ts`, `windowsSharedFolders.ts`, `windowsPaths.ts` | Pass | Pass | N/A | Pass | — |
| `windowsSetup.ts` | Pass | Fail: it also starts the node | N/A | Fail | AR-008 |
| `windowsServerManager.ts` | Pass | Pass | N/A | Pass | its stop is AR-003 |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `W/electron/server/wsl/windowsSetup.ts` | Pass | Fail | Medium | Fail | AR-008 |
| others | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Native spawn and `taskkill` on Windows | Pass | Pass | Pass | Pass | — |
| Windows `requestGracefulStop` over Node IPC | Fail | Fail | Fail | Fail | It becomes unreachable on Windows; its replacement is AR-003's stop |
| Windows `resources/server` (SR-010) | Fail: the base start sequence, `AppDataService`, the dispatch branch and `npm-before.mjs` are missing; the workflow lines are wrong | Fail | Fail | Fail | AR-011 |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Native-Windows node path | No | Pass | Pass | DEC-013 leaves its data untouched, with no import |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Windows start path | Pass | Pass | Pass | Pass |
| Release (archive) | Fail: one asset above GitHub's limit | Pass | Pass | Fail (AR-006) |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| C-W1, C-W2 | Yes | Pass | N/A | Pass | — |
| Desktop ↔ renderer messages | Yes | Fail | N/A | Fail | AR-005 |

## Design Walk Verdict

`Fail`.
- **UC-B1:** the walk passes "complete" without REQ-B1's engine install (AR-002).
- **UC-B3:** the update meets `NO_PACKAGES_VOLUME` and a starter that cannot open `/run/autobyteus` (AR-004).
- **UC-B4:** walked only for mounts. The embedded window's file, folder, drop, browser and reset flows are not walked (AR-001).
- **REQ-B11 / AC-B12:** a Windows start runs `BaseServerManager.startAttempt`, which needs the removed bundle (AR-011). On Windows the devkit's default lookup finds nothing and gives the generic "No AutoByteus installation found", not the REQ-B11 text (AR-012).
- **REQ-B6:** "when the app quits, Your AutoByteus and the computers stop as the Mac's engine stops" is not walked (AR-003).

## Material Premise Validation

### MP-1: the exported archive carries Docker's `/.dockerenv`

- Related requirement: REQ-B1 and UC-B6 (computers come from the Linux engine in this node).
- Initiating basis: Contract. C-W1 says "the archive is the image exported (`docker export`) plus the WSL layer".
- Evidence:
  - Docker creates `/.dockerenv` in every container's filesystem.
  - A published docker-to-WSL conversion removes it after `wsl --import` of a `docker export` (`gist andyneff/a5a86c43…`).
  - Core decides "in a container" from that file alone (`runs-in-container.ts` l.9-12: `fs.existsSync("/.dockerenv")`).
  - With it, the `computer-engine` role is `container`-unavailable (`extension-availability.ts` l.14-15, 24, 32). The private network and the loopback hints also switch.
- Forward path: release step → `docker export` → `wsl --import` (P-18) → the starter → the server reads `/.dockerenv` at startup → the Computer Engine card says "works for AutoByteus running directly on a computer, not in a container".
- Reachability: `Reachable` if the file is in the export. It is not verified on P-17's tar (the founder's PC was not touched for this review).
- Consequence and response: UC-B6 would fail entirely. The archive layer must state that it removes the file and check it (AR-007). That is cheap and needed in either case.

### MP-2: one release asset of about 2.3 GB

- Basis: Contract. GitHub's "About releases" says each release asset must be under 2 GiB (2,147,483,648 bytes). The design's example is `bytes: 2456789012`. W-13 measured the image at 2.31 GB compressed, and P-17's export at 5.50 GB uncompressed.
- Reachability: `Reachable` at the first `build_only` release run.
- Response: AR-006.

### MP-3: the node cannot reach the desktop's browser bridge on `127.0.0.1`

- Basis: Contract.
  - The bridge listens on Windows' `127.0.0.1:<port>` and gives the node `AUTOBYTEUS_BROWSER_BRIDGE_BASE_URL=http://127.0.0.1:<port>` (`browser-bridge-server.ts` l.63, 76).
  - In WSL's default NAT networking, the Linux's `127.0.0.1` is its own. Only Windows → Linux `localhost` is forwarded (P-21: the reverse was not probed; Microsoft's WSL networking page says Linux reaches Windows apps by the host's IP).
  - Mirrored networking would change this, but it is the user's global `.wslconfig`, which the design rules out (W-10).
- Reachability: `Reachable`. Agents' browser tools in the embedded window are an existing feature.
- Response: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| What the embedded window's file, folder, drop, browser and reset features do when the node is in WSL | These are existing behaviors on the user's only node. Some choices change what a Windows user sees, for example browser tools unavailable, or the folder picker limited to shared folders. | The design lists each one and decides it. A choice that changes visible behavior goes to the founder (AR-001). | Open |

## Review Decision

Round 11 (ARCH-REV-011): `Pass`.

Round 10 (ARCH-REV-010): `Fail` (Design Impact, AR-024).

## Findings

Round 11 (ARCH-REV-011): AR-024 and AR-025 are resolved (round-11 table). No finding is open.

Round 10 (ARCH-REV-010): AR-023 and CR-18 are resolved; CR-17's direction is right, with AR-024 (Medium) open in its rule and AR-025 (Low) in its contract.

### AR-024 — Medium — category 11 (Design Walk): the Windows listener rule depends on Windows' display language, and a failed read is undecided

- Protects: AC-B5 / UC-B3 / UC-B12 (Restart and every start keep the busy-port refusal; CR-17's required action "keep the busy-port protection"), REQ-B9 (Windows 11 on x64; no display-language limit).
- Problem:
  1. DS-B2 step 0 defines a holder as "a `LISTENING` entry on `:<port>`". `netstat` prints its state column in the display language (German Windows: "ABHÖREN"; sources above), and in the console's OEM code page. On such a PC a parser written to the spec finds no holder when a Windows program really holds the port.
  2. The design does not say what happens when `netstat.exe` or `tasklist.exe` fails, times out, or cannot name a pid's image. That choice decides between refusing a start and running it, so it is not left to implementation.
- Walk (supported trigger: a Windows 11 PC in German with another program on 42817, the case CR-17 keeps):
  - before SR-029 the base's exclusive bind refused it on any language, with "Backend port 42817 is in use";
  - with step 0 as written, nothing is found and the start runs. In mirrored mode the guest's bind gets `EADDRINUSE`, the starter waits the full 300 s, then the server fails: "isn't responding" after five minutes, with no program named. Under NAT the Linux binds inside its VM, the relay cannot take the Windows port, and the desktop's health checks reach the other program. `waitForServerReady` has no failing deadline, so the window stays on "Starting" with the "taking longer" note.
  - So the refusal regresses from a named, immediate error to a long wait or an endless one.
- Proportionate response (the Solution Designer chooses):
  - define a listening row by fields that do not depend on the language, for example a `TCP` row whose local address ends in `:<port>` and whose foreign address is `0.0.0.0:0` or `[::]:0` (Windows prints these only for listening sockets), with the pid from the last column. Or read the listener table through a language-independent source, such as `Get-NetTCPConnection -State Listen -LocalPort <port>` (`OwningProcess`), at the cost of a PowerShell start.
  - From `tasklist`, read only the CSV's first field, the image name.
  - State the failure rule. One consistent choice: a failed or timed-out read is logged and treated as "nothing found", so the guest's bind probe decides, as the design already does for every case step 0 cannot see. A listener whose image cannot be read counts as a foreign holder with its pid only, unless the design prefers otherwise.
  - Add a localized `netstat` line, a failed read and an unnamed pid to the parser's tests.

### AR-025 — Low — category 5 (Ownership And Reuse): the refusal's existing contract is implied, not named

- The existing owners are `PortConflictError` (`backendPortAvailability.ts`, the message "Backend port {port} is in use") and `PortConflictDiagnostic` (`types/serverStatus.ts`: `owners: {pid, executable}[]`, `inspection`). The window's Copy details already renders it. `portOwnerInspector.ts` is the existing reader of port owners, for darwin and linux only.
- DS-B2 step 0 says "the existing … with the program's name and pid in the details", which implies these, but does not name them. Without the names, an implementation could add a second error or diagnostic shape.
- Fix in writing:
  - `windowsPortHolder.ts` returns the non-WSL owners in `PortConflictDiagnostic['owners']`'s shape and imports only `types/serverStatus` and Node, nothing from `electron/server`;
  - `WindowsServerManager`'s override throws the existing `PortConflictError` with `inspection: 'available'`;
  - `portOwnerInspector.ts` stays darwin/linux. Alternatively, place the Windows reader as its win32 branch; either is fine once it is stated.

Round 9 (ARCH-REV-009): CR-15 is resolved, as are CR-16's rule and AR-022 (round-9 table). AR-023 (Low) is open and can be fixed in passing.

### AR-023 — Low — category 11 (Design Walk): part (1) of "the node's port across a stop" names one of the desktop's three transports

- DS-B12's part (1) calls `session.defaultSession.closeAllConnections()`, and says the main process's own requests to the node "keep no idle connection (closed with it)". They are not closed with it:
  - `nodeRequestFetch` sends the main process's node requests through Chromium on its own session, `session.fromPartition(NODE_REQUEST_PARTITION)` (`desktopPrivateNetwork.ts:15-18`). It is used by `nodeUpdateClient` (DS-B4), `nodeConnectService` and `electronApplication`. That session has its own pool, and `defaultSession.closeAllConnections()` does not touch it.
  - The health checks use `axios` (`baseServerManager.ts:222`, `HealthChecker.ts:29`) on Node's HTTP agent, which keeps connections alive by default.
- Either kind of connection, left open when WSL stops, is a `CLOSE_WAIT` like P-36 probe 1's six, and leaves the relay's entries on the port. Part (2) still bounds the wait, so the start does not fail, but the restart can take about two minutes, the delay part (1) exists to avoid.
- The fix stays with the same owner and order (`WindowsServerManager.stop()`, before step 1 and after the stop): close the node-request session too, and give the health checks no kept-alive connection (an agent without keep-alive, or `Connection: close`). Add both to the desktop test.
- Also, part (2) says "Docker and Mac nodes get the same, more exact check". Only Docker and WSL nodes run the starter; a Mac embedded node does not. Say "Docker nodes".

Round 8 (ARCH-REV-008): CR-13 and CR-12's premise were resolved. AR-022 (Low) was open.

### AR-022 — Low — category 9 (Owner-To-File Mapping): the change scope still says core's computer path is left alone

- DS-B3a changes core: `src/computers/shared-folders.ts` (`sharedRootFromHost`, `sharedRoot.missing`, no `mkdir` on a WSL node), the composition that reads the flag, and the `SharedFoldersView` type. It also changes the web: `sharedFoldersStore`, `SharedFolderRow.vue`, and two message keys.
- But three places in the spec still say otherwise:
  - B.4 (l.184) says "Nothing changes … in core's computer path";
  - B.5's "Left alone" (l.229) lists "core's `computers/*`";
  - the escalation trigger (l.172) names only DS-B11's additive branch.
- The change is additive and gated on a variable only the WSL start sets, so REQ-B10 holds. Write it down as DS-B11 and DS-B12's core changes are: one line in B.4 and the trigger, and the files in B.5's core and web lists. `computer-folders.ts` stays unedited.

Round 7 (ARCH-REV-007): CR-9 and CR-10 were resolved. AR-018 and AR-021 (Low) were open.

### AR-021 — Low — category 9 (Owner-To-File Mapping): a stale line in B.5

- B.5 l.223 names "`autobyteus-server-ts/docker/starter/cli.mjs` or `starter.mjs`" for `--launch-credential-from-env`. DS-B2 (AR-020) says the flag belongs to `starter.mjs` and that `cli.mjs` is the host-command client. Make B.5 say `starter.mjs` (through its small entry). The code already does this.

Round 6 (ARCH-REV-006): AR-019 and AR-020 were resolved. AR-018 (Low) was open.

Round 5 (ARCH-REV-005): IR4-F1…F4 were resolved. AR-019 (Medium) was open, and AR-018 and AR-020 (Low).

### AR-019 — Medium — categories 4 (Boundary) and 5 (Ownership): the root start script acts on paths it does not own

- Type: Design Impact. Protects REQ-B3 and REQ-B13 (the wall: the node's user gets nothing beyond itself; root runs only fixed files), AC-B7 (the user's distributions untouched) and UC-B4/UC-B5.
- Problem:
  1. **The sweep reaches outside Your AutoByteus.** DS-B2's new detach step unmounts "every `drvfs` mount under `/mnt`", then runs `find /mnt -mindepth 1 -depth -type d -empty -delete` as root. Under `/mnt` there are also:
     - `/mnt/wslg`, WSLg's own mount;
     - `/mnt/wsl`, WSL's space shared by every distribution, through which Docker Desktop bind-mounts, and under which `wsl --mount` attaches the user's disks.
     
     `find` without `-xdev` descends into them and deletes empty folders there, including on a disk the user attached. An unmount under `/mnt/wsl` is seen by the other distributions. Only `/mnt/<drive letter>/…` (C-W3's paths) and the AutoByteus-Shared mount point belong to this script. With automount off (C-W1's `wsl.conf`), nothing else creates those.
  2. **Root writes and trusts a file in `vncuser`'s folder.** The script writes `/run/autobyteus/starter.pid` as root, but `/run/autobyteus` is owned by `vncuser` (mode 0700, DS-B2). On a restart without the Linux stopping (Restart; the start rule's stop then start; P-23 and P-26 keep the session), a program of the node's user, for example an agent's command, can leave `starter.pid` as a symlink. Root's write then follows it to any file. `protected_symlinks` covers only sticky, world-writable folders, not this one. `--stop` also sends SIGTERM, as root, to whatever pid the file holds.
- Material premise: MP-6.
- Required update:
  - **The sweep:** the detach step unmounts only mounts whose mount point is under `/mnt/[a-z]/` (or is `/mnt/[a-z]`), plus the AutoByteus-Shared mount point. It removes empty folders only there, with `find /mnt/[a-z] -xdev …`. `/mnt/wsl` and `/mnt/wslg` are never touched.
  - **The pid file:** it lives in a root-owned folder (for example `/run/autobyteus-root`, root 0700, made by the script). The script writes it without following a link, and `--stop` checks that the pid is still the starter (`/proc/<pid>/exe` or `cmdline`) before signalling.
  - Add both to B.13's start-script checks: a symlink at the old path is not followed; mounts under `/mnt/wsl` stay put.

### AR-020 — Low — category 9 (Owner-To-File Mapping): the starter's entry and its server starts are written imprecisely

- B.5 names "`cli.mjs` or `starter.mjs`" for `--launch-credential-from-env`. `cli.mjs` is the host command (a socket client), so the flag belongs to the entry, `starter.mjs`. Its ES imports are evaluated before its body, so "out of `process.env` at entry, before it loads anything else" needs one of two shapes:
  - a small entry that deletes the variable and then imports the starter dynamically;
  - a deletion at the top of a module that the starter imports first.
- DS-B2 lists "a crash restart" among the servers the starter starts, and B.13 has a positive check "after a starter-run server restart". The starter has no such restart: a server exit while supervising ends the starter (`starter.mjs` header; `server-supervisor.mjs` supervising mode). With supervisord no longer restarting it, the desktop's Restart starts a new one with a fresh credential, as DS-B2 says. The starter's own server starts are first start, switch and rollback, so the B.13 check covers those three.

Round 4 (ARCH-REV-004): AR-015…AR-017 were resolved. AR-018 (Low) was left for implementation.

### AR-018 — Low — category 11 (Design Walk): two places written imprecisely

- **The no-probe rule's scope.** DS-B12 applies "ready when reported and allowed" to "a node reporting `wslNetworking: 'mirrored'`". The reason for the rule is that *the PC* cannot reach its own mirrored address. A window on another computer (kind `remote`, for example a Mac window on Your AutoByteus) can probe that address, and its probe also catches a missing firewall rule. Apply the rule only when the kind is `embedded`. `remote` keeps today's probe, and `local_container` is unchanged, because its target reports `null`.
- **C-W5 `your-autobyteus:get-info`.** The row adds `wslNetworkingRequested`, but its example omits the field, and its reader column names only `ComputersManager.vue`. The new reader is `WslNetworkSetupCard.vue` (the restart line).

Round 3 (ARCH-REV-003): AR-015, AR-016 and AR-017 were open. AR-013 and AR-014 are resolved (round-3 table). AR-001…AR-012 were resolved in round 2. Earlier entries are kept as written.

### AR-015 — Medium — categories 3 (Spines) and 5 (Ownership): the networking mode is read from the requested setting, not from the running WSL

- Type: Design Impact. Protects REQ-B14 ("never an address that does not work"), AC-B15 and UC-B12.
- Problem:
  - DS-B12 and B.13 make the user's `%USERPROFILE%\.wslconfig` the owner of "WSL's networking mode". The desktop reads it at each start and passes `AUTOBYTEUS_BIND_HOST` and `AUTOBYTEUS_WSL_NETWORKING` to the node (DS-B2 step 3).
  - The file holds what the user asked for. The mode the Linux actually runs in belongs to the running WSL VM, and the two differ in reachable cases:
    1. The user saves step 1 and reopens AutoByteus without step 3's `wsl --shutdown`, while his Ubuntu or Docker Desktop keeps WSL's one VM running. The new setting applies only when the VM restarts. P-30 itself needed `wsl --shutdown`.
    2. The PC's Windows build lacks the feature. WSL then starts in NAT and only warns ("Mirrored networking mode is not supported"; microsoft/WSL issues). DEC-012 allows any Windows 11, and Microsoft documents mirrored mode from 22H2.
  - In both cases the desktop passes `mirrored` while the Linux runs NAT. The node then binds `0.0.0.0`, `node-network-service` takes its normal path (l.136-153), reports WSL's `172.x` interface as the local network, and Phone access offers that address. That is the outcome REQ-B14 rules out, and the one AR-013 found.
  - The reverse difference (file NAT, VM still mirrored) only makes the node more closed, so it is harmless.
- Material premise: MP-5.
- Required update: the owner of the fact is the running Linux. `autobyteus-wsl-start` (root, before `exec supervisord`; it already prepares the environment in DS-B2) reads `wslinfo --networking-mode` and exports `AUTOBYTEUS_BIND_HOST` and `AUTOBYTEUS_WSL_NETWORKING` from it. If the command is missing or prints anything else, the result is NAT (closed). The desktop's `.wslconfig` read, if kept, only tells the panel "saved; restart needed" when the file says mirrored and the node says NAT. It never sets the bind host. Update DS-B2 step 3, DS-B12 "The fact", B.13's row, and AC-B15 (add: the setting saved without a WSL restart → still the steps, no `172.x` address).

### AR-016 — Medium — categories 2 (Data Contract), 7 (Interfaces) and 11 (Design Walk): the Windows panels' rules are left to implementation

- Type: Design Impact. Protects UC-B12, REQ-B14 and AC-B15, and the existing first-time "allow phones on this network" offer (`wifiAllowOffer`, PFU-001/REQ-011).
- Problem (B.5's web row says only "the Phone access panel and the pairing panel: on a Windows node in NAT mode, the setup steps; in mirrored mode, the local-network way's readiness as in DS-B12"):
  1. **How the renderer knows the mode.** No field carries it. `NodeNetwork` (`W/types/remoteAccess.ts`) has `runsInContainer` and the addresses, and C-W5's window context has `nodeSharesThisComputer`. With the NAT branch, the report has no addresses, so `blockedReason` gives today's `no_network`, not the steps. If the panel guesses NAT from "Windows and no addresses", a mirrored PC whose Wi-Fi is off is shown steps it has already done. The fact needs one owner and one field: for example `NodeNetwork.wslNetworking: 'nat' | 'mirrored' | null`, written by `node-network-service` from `AUTOBYTEUS_WSL_NETWORKING`.
  2. **Readiness without a probe, and the first allow.** Today a way is ready only when `probeNodeIdentity` reached a candidate (`checkAddresses`, `readinessFromChecks`). The allow offer appears only when a `local_network` candidate *answered* with `network_refused` (`wifiAllowOffer`). From the PC, the mirrored Wi-Fi address answers nothing (P-30). DS-B12 says the way is "ready when the node reports the address and listens on it", but the PC cannot check "listens", and the rule says nothing about the allow:
     - if "ready" ignores `allowed`, a first-time user gets a QR code for a network the node refuses, and the phone dead-ends, because `wifiAllowOffer` returns `null` once the way is ready;
     - if the probe stays, the way is never ready and the allow is never offered.
     
     The design must state the rule and its owner (`phoneConnectionWays.ts` or `phoneAccessStore.ts`). For example: on a mirrored Windows embedded node, `local_network` is ready when the node reports an address and `localNetwork.allowed`; when not allowed, the panel offers "Allow and show QR code" without waiting for a refusal.
  3. **"Restart AutoByteus" (step 3).** C-W5 has only `restart-server` → `WindowsServerManager.restart` (DS-B5 stop, then DS-B2). DS-B12 says "`WindowsServerManager.restart` after `wsl --shutdown`". That order kills the node and its kept computers without DS-B5's graceful stop. The order must be: DS-B5 stop → `wsl --shutdown` → DS-B2. It needs its own channel in C-W5 (or a field on `restart-server`), with its writer and reader.
  4. **The readers of the network report.** Two web stores read `/remote-access/network`: `phoneAccessStore` and `privateNetworkNodesStore` (l.162: local-network visibility, "this computer" readiness, the allow at l.312). B.5 names neither, and "the pairing panel" is not a file. Name the components and stores that change, including what local-network visibility (`ThisNodeCard`, `LocalNetworkFoundCard`; mDNS announces through Bonjour on the Linux's interfaces) shows in NAT mode.
- Required update: write the four rules above into DS-B12 and C-W5, and the files into B.5. Add the walk to B.14: NAT → steps; mirrored, not yet allowed → allow, then QR; mirrored, allowed → QR; the restart order.

### AR-017 — Medium — category 1 (Use Cases): a Windows Docker node's phone access loses this computer's facts

- Type: Requirement Gap (a use case that passes through the area, with no decision). Protects the existing Phone access for a Docker node on the same computer (`PhoneNodeKind 'local_container'`) on Windows. Windows Docker nodes are supported (`scripts/public/docker/autobyteus-docker.ps1`).
- Problem:
  - For a node in a container on this computer, Phone access takes this computer's addresses from the embedded node's report (`phoneAccessStore.ts` l.170-182; `phoneConnectionWays.ts` l.9-14: "this computer's facts come from the embedded node").
  - Today the Windows embedded node is native, so its report has Windows' Tailscale and LAN addresses. The Windows launcher publishes a Docker node on `127.0.0.1` and this computer's Tailscale address, and on the LAN address with `--allow-local-network` (`ContainerConfig.ps1` l.18-62).
  - After 792, the embedded node is Your AutoByteus in WSL. In NAT, the default, its report has no addresses (DS-B12's branch). For a Docker node the desktop reaches at `localhost`, the kind is `local_container` with empty host facts, so every way is empty and the panel says `no_network`. Today its Tailscale way works.
  - In mirrored mode the facts come back only if mirrored carries the PC's Tailscale interface, which is open in AC-B15.
- Required update: the founder decides one of:
  - a Windows Docker node's phone access also needs the mirrored setup, and its panel shows DS-B12's steps instead of `no_network`;
  - it keeps today's behavior from another source of this computer's facts.
  
  Then the design adds the case to DS-B12 and AC-B15. This is not a reason to add networking code by default. DEC-019's "configuration first" already points to the first option.
- Recipient: Solution Designer (the founder's decision, then the design).

### AR-013 — High — category 1 (Use Cases): phones and other computers can no longer reach Your AutoByteus

- Type: Requirement Gap, User Approval Required, with a design part. Protects UC-B4 and REQ-B1 ("the user's only AutoByteus"; the window's node features), and the existing phone access and pairing of the embedded node.
- Problem:
  - Today the desktop's embedded node listens on `0.0.0.0` (`S/src/app.ts:24`; the desktop passes only `--port`).
  - Phone access offers this computer's addresses for it: the local network, Tailscale, a VPN, a company address (`phoneConnectionWays.ts` l.9-16, kind `embedded`: "its facts are this computer's"; `node-network-service.ts` l.120-180 reads the node's own interfaces).
  - On Windows shape B:
    - the node binds `127.0.0.1` in its Linux (C-W1 env);
    - WSL's default NAT networking forwards only Windows `localhost` to the Linux, never the LAN (P-21; Microsoft's WSL networking page: LAN access to a WSL 2 listener needs a port proxy, which needs an administrator, or mirrored networking in the user's global `.wslconfig`);
    - the node's own interface facts are the WSL NAT subnet (a private 172.x address the panel counts as a local network), not Windows' Wi-Fi or Tailscale.
  - So a Windows user's phone access, and any other computer pairing with this node, silently stop working, and the Phone access panel offers an address that does not work. The design and the requirements do not mention it. (Round 1 also missed it.)
- Material premise: MP-4.
- Required update: the founder decides what Windows offers. Two directions:
  - a Windows-side relay owned by the desktop, for example the app listening on the LAN for the node's port, with Windows' firewall prompt and the node-access rules unchanged;
  - phone and remote access marked "not on Windows yet", with the panel saying so (and a follow-up).
  
  Then the design gives the chosen path its spine, including what the Phone access panel shows for this node.
- Recipient: Solution Designer (for the founder's decision).

### AR-014 — Low — category 11 (Design Walk): two places written wrong

- DS-B2's start script runs `exec /usr/bin/supervisord`, but P-28 found the image's supervisord at `/usr/local/bin/supervisord`.
- B.5 says "`components/settings/sharedFolders/*`: Add folder, access and remove go through `windowsSharedFoldersStore`". The picker call and Open are in `stores/sharedFoldersStore.ts` (l.112 `showFolderDialog`, l.126 `openFolder`). That store is the one that branches; otherwise the 808 Add folder would get `show-folder-dialog`'s `NOT_SHARED` refusal.
- Fix in passing.


### AR-001 — High — category 1 (Use Cases): the embedded window's "same computer" flows break on Windows

- Type: Design Impact. Visible choices within it need approval.
- Protects: UC-B4 ("agents, runtimes and data are in Your AutoByteus"), REQ-B1 ("the window shows it"), DEC-013 (native data untouched).
- Scope status: Within Approved Scope. A per-feature choice that changes visible behavior is a Requirement Gap for the founder.
- Problem: the window stays bound to `embedded-local`, and the node keeps `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1`. Several features of that window assume the node runs on the same computer:
  1. The Files panel and previews read every absolute path as a local file through the desktop (`fileExplorerContentActions.ts:48`, `useEventMonitorFilePreview.ts:117`). The node's paths (`/home/autobyteus/…`) do not exist on Windows.
  2. The native folder picker gives Windows paths (`D:\proj`) for workspace roots, application roots and skill sources (`mobileFeatureGates.ts:67-75`, `ChatWorkspaceMenu.vue:248`, `ApplicationWorkspaceRootSelector.vue:112-114`, `SkillSourcesModal.vue:139`). The Linux node cannot open them.
  3. Composer file drop and attach work by path (`useComposerFilePathDrop.ts:41`, `useContextAttachmentComposer.ts`).
  4. The agents' browser bridge is on Windows' loopback (MP-3). DS-B2's `WSLENV` list also omits the runtime overrides (`electronApplication.ts:420`).
  5. Reset server data (`electronApplication.ts:321-324`) deletes the Windows `~/.autobyteus/server-data`, the 1.5.8 data DEC-013 leaves untouched, and does not reset the node in Linux.
- Required update:
  - List these flows as passing-through use cases.
  - Separate the fact "this window is its node's own" from "the node shares this computer's files and loopback", with one owner for the second fact. The desktop knows it per platform.
  - Decide each consumer. Existing behaviors are available:
    - the `node-file` route of non-embedded windows;
    - upload instead of path for drops;
    - a node-side folder choice, or the shared-folder mapping (C-W3);
    - a reachable browser bridge, for example on the WSL host address, or a decision to leave it out;
    - Reset aimed at the node's data, or hidden.
  - Send the choices that change what the user sees to the founder.
- Why proportionate: these flows break on the first day for every Windows user.
- Recipient: Solution Designer.

### AR-002 — High — category 11 (Design Walk): REQ-B1's engine install at first start has no step

- Type: Design Impact. Protects REQ-B1 ("installed and turned on in that AutoByteus by the app at first start", DEC-004) and UC-B1 ("opens … with Your AutoByteus Running" on the Computer Engine card).
- Problem: DS-B1 and DS-B8 end at "start → ready", and B.12's four steps have no install. The walk calls UC-B1 complete. Nothing decides:
  - who installs and turns on the engine (the desktop through the node's extension API as owner?);
  - when it happens;
  - what the user sees when the catalog has no `linux-x64` build yet (800 unpublished) or the install fails.
- Required update: either add the step with its owner, call, place on UIS-W1 and outcomes, or obtain the founder's approval to change REQ-B1 so that the user installs the engine from the card.
- Recipient: Solution Designer.

### AR-003 — High — category 3 (Spines): no stop path through the held `wsl.exe`

- Type: Design Impact. Protects REQ-B6 and AC-B6 ("the computers stop when the app quits"; 808 UC-017, kept computers come back stopped), and UC-B3 and UC-B5 (Restart).
- Problem: today's Windows graceful stop is the Node IPC channel (`windowsServerManager.ts` `requestGracefulStop` → `ManagedBackendShutdownClient`, `stdio 'ipc'`). There is no such channel through `wsl.exe`, and Windows signals do not reach the Linux process. B.11 replaces only `forceStop`. DS-B9 says "exit → stopped (the Linux idles out 15 s later)", which is the node and its QEMU virtual machines killed when WSL stops the instance (P-23). Two things follow:
  - no graceful server or engine stop;
  - a reopen inside that window meets the old node on the port and data folder (P-24). The design says "the app … knows when it already runs" but gives no rule.
- Required update: a stop spine with its owner (`WindowsServerManager`):
  - what it sends, for example a `wsl.exe -u autobyteus` call that signals the starter, whose SIGTERM path stops the server and ends with 0 (`starter.mjs:60, 96-104`);
  - how it confirms the stop (the held process exits with 0);
  - its time limit and force step (`wsl --terminate AutoByteus`);
  - the start's rule when a previous node still runs.

  Restart (DS-B5) uses the same stop. List the IPC stop as removed on Windows.
- Recipient: Solution Designer.

### AR-004 — High — category 11 (Design Walk): the starter in this Linux refuses every update and cannot open its socket

- Type: Design Impact. Protects UC-B3, REQ-B4 ("follows the app's release", data kept) and AC-B5.
- Problem: DS-B4 relies on "the existing path", but run as the ordinary user in this Linux, the starter fails two ways:
  - It refuses updates with `NO_PACKAGES_VOLUME` unless `/home/autobyteus/server-packages` is its own mount (`update-service.mjs:31-38`, `system-facts.mjs:29-36`, `starter-paths.mjs:11`). In the WSL Linux, that folder is a plain directory, created by root in the image (`Dockerfile.monorepo`, `RUN mkdir -p … /home/autobyteus/server-packages`).
  - It serves C2 on `/run/autobyteus/starter.sock` (`starter-paths.mjs:13`, `starter-socket.mjs:68`). The ordinary user cannot create that folder, and `/run` is fresh at each Linux start.
- Required update: the archive's WSL layer and a root step at each Linux start (beside `mountAll`, through `WslHost.asRoot`) provide what the starter requires, without changing C1–C4:
  - packages folder as its own mount (for example a bind mount of itself);
  - `/run/autobyteus` owned by `autobyteus`;
  - the ownership of `/home/autobyteus/*`.

  Prove it with one real update in the prototype.
- Recipient: Solution Designer.

### AR-005 — Medium — category 2 (Data Contract): the desktop ↔ renderer messages are not written

- Type: Design Impact. Protects UC-B1, UC-B3, UC-B5, UC-B8 and REQ-B8.
- Problem: the setup runs in the desktop, but the screens are in the renderer, and no message between them is written:
  - steps and progress (`{done} of 2.3 GB`);
  - drive choices with free space;
  - UC-B8 reasons, Try again and Check again;
  - the later-opening and "Updating AutoByteus to {v}…" states;
  - the Your AutoByteus row's version, drive and disk used, and how `ComputersManager.vue` knows the node is "the Windows app's own";
  - Restart;
  - the shared-folder IPC answers and refusals.

  The Change Scope also lacks `preload.ts`, `electronApplication.ts` and the first-start and loading components.
- Required update: write each message with its fields, writer, reader and an example, and list those files.
- Recipient: Solution Designer.

### AR-006 — Medium — category 2: C-W1 is one asset above GitHub's per-asset limit

- Type: Design Impact. Protects UC-B1 and AC-B1 (the release's archive is downloadable).
- Problem: MP-2. The description asset's name and URL are also not stated.
- Required update:
  - Decide the archive's form: parts below 2 GiB, each with `sha256` and `bytes` in C-W1, or a compression that `wsl --import` accepts, measured below the limit.
  - Name the description asset and the URL the app builds.
  - Measure it in the `build_only` run.
- Recipient: Solution Designer.

### AR-007 — Medium — category 2: the archive's Linux is not specified as a non-container node

- Type: Design Impact. Protects UC-B6 and REQ-B1.
- Problem: MP-1 (`/.dockerenv` turns the engine role off). Also, `docker export` drops the image's `ENV`, for example `NODE_ENV=production`, `BROWSER` and `HOME=/root` (`Dockerfile.monorepo` ENV block). `autobyteus-wsl-start` names only `.env`.
- Required update: C-W1's WSL layer lists what it removes (`/.dockerenv`) and the environment the start script sets or deliberately drops. Add an archive check that `runsInContainer()` is false and the engine is offered on `linux-x64`.
- Recipient: Solution Designer.

### AR-008 — Medium — category 6 (Dependency Graph): a new reciprocal folder pair, and missing edges

- Type: Design Impact. Protects the repository's strict `pnpm check:module-cycles` gate.
- Problem: as in the Dependency Graph Verdict. `WindowsSetup` drives `WindowsServerManager`, so DS-B1 repeats DS-B2's start. The planned graph also lacks the composition, preload, renderer and `nodeUpdateClient` edges.
- Required update:
  - The composition (`electronApplication.ts`) drives `WindowsSetup.run` (ends at "set up") and then DS-B2's `mountAll → start`.
  - Place `windowsSetup.ts` outside `electron/server/`, or keep every `wsl/` file free of imports into `electron/server`.
  - List all edges.
- Recipient: Solution Designer.

### AR-009 — Medium — category 3 (Spines): DS-B3 has no single driver and an inconsistent order

- Type: Design Impact. Protects UC-B4, UC-B5, REQ-B3, REQ-B7 and AC-B8.
- Problem:
  - "The renderer" drives a sequence across desktop IPC and node REST without a named owner.
  - The steps write C-W2 before core's add, yet a failed core step "leaves C-W2 unchanged".
  - Nothing says what happens when an unmount fails after core's Remove. For example, with 808's "Later", a running computer's virtual machine still shares the folder. The node's agents see every mounted folder (the mount set is their wall), so a mount left behind keeps a removed folder visible to them.
- Required update:
  - Name one owner (a store) and one order, for example mount → core → C-W2 last, or an explicit rollback.
  - Give each failure its outcome, including a busy unmount.
  - `WslHost.asRoot` passes paths as arguments, never inside a shell string, because the paths are user-chosen.
- Recipient: Solution Designer.

### AR-010 — Low — category 1: stale or inconsistent text

- REQ-B2 still says the Linux is "imported from a pinned, checksum-checked Ubuntu WSL image".
- UC-B5 lists "Edit folders", which B.12 removes.
- The Recommendation section and DEC-011 describe the container shape.
- UC-B8 says "older than 10 22H2".
- The requirements meta says "SR-004".
- The investigation notes' "Design consequences" after W-17 say AutoByteus runs in a container, with no note that DEC-014 superseded it.
- The design's head says "SR-003", with no SR-009 line for Part B.
- B.5 lists `serverManagerFactory.ts` as Modify with "no change in shape", and names "`electron/main.ts` area" for the start sequence, which is `application/electronApplication.ts`.
- SR-010: the DEC-015 row of `requirements-doc.md` sits after the "Prerequisite (SR-008)" paragraph, outside the decisions table, so it does not render as a row.
- Fix in passing.

### AR-011 — Medium — category 10 (Removal): the bundle's removal plan misses readers and cites wrong lines (SR-010)

- Type: Design Impact. Protects REQ-B11, AC-B12, UC-B9 (Linux ARM64's release checks) and DEC-013 (native data untouched).
- Problem: see the SR-010 Delta table.
  - `getServerRoot` is called by the base start sequence, which also prepares and validates the bundle and the Windows data folder on every start.
  - The dispatch's `win32` branch and `npm-before.mjs` are left behind.
  - The cited workflow lines belong to the Linux ARM64 job.
  - "The implementation lists every reader" defers a list the design's removal plan must hold (Principle 17).
- Required update:
  - Decide where bundle preparation lives: move `getServerRoot`, the first-run initialization and the environment validation out of `BaseServerManager`'s shared start into the native-node managers (Mac and Linux), or into an owner those managers use. State what `WindowsServerManager`'s start does instead (DS-B2).
  - State that the Windows app creates no `~/.autobyteus/server-data`.
  - Remove the dispatch's `win32` branch, or make it refuse plainly, and remove `npm-before.mjs` with its spec.
  - Correct the workflow citation.
  - Keep this list in B.11 as the reader inventory the reviews check.
- Recipient: Solution Designer.

### AR-012 — Medium — category 11 (Design Walk): where the devkit's Windows refusal appears is not decided (SR-010)

- Type: Design Impact. Protects REQ-B11 ("says so plainly and names what to use instead") and AC-B12 ("run on Windows against it, refuses with the REQ-B11 text").
- Problem: B.11 has two rules that do not give that result.
  - "`standardAutoByteusInstallLocations` returns none for `win32`" sends the default lookup to the generic "No AutoByteus installation found" (`autobyteus-installation.ts` l.205).
  - "An installation without `resources/server` refuses: … on Windows, AutoByteus runs in its own Linux" would also give that Windows text for a broken Mac or Linux installation (today l.69-73).
  - What happens to `--autobyteus <a built autobyteus-server-ts folder>` on Windows (`serverFolder`, l.79-86) is not stated. REQ-B11 refuses only the installed app.
- Required update: one rule with its owner. For example: on `win32`, the default lookup and an installed Windows app both refuse with the REQ-B11 text; another platform keeps today's messages; a server folder on Windows works as today or refuses, chosen explicitly.
- Recipient: Solution Designer.

## Review Scorecard

Round 11 (ARCH-REV-011):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (the existing `PortConflictDiagnostic`) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-025 resolved) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-024 resolved: language-independent read and a failure rule) |

Overall: 10 / 10.

Round 10 (ARCH-REV-010):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (every start path named for step 0; CR-18's wait accepted with its screen) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — (DS-B2 step order matches `startAttempt`) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 9.5 | AR-025 (Low) |
| 6 | Dependency Graph | 10 | — (`electron/server` → `electron/windows` only; no reverse edge) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — (B.5 lists `windowsPortHolder.ts`, `starter-paths.mjs`, `WindowsSetup.vue` and its keys) |
| 10 | Removal And Legacy | 10 | — (the base's bind preflight is replaced for the WSL node only) |
| 11 | Design Walk | 8 | AR-024 (Medium) |

Overall: 9.77 / 10. Category 11 is below 9.5, so the round fails.

Round 9 (ARCH-REV-009):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (CR-15: transition, retry and quick reopen covered) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — (DS-B5 with CR-16's rule; the port across a stop) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (the desktop owns its connections; the starter owns "port free") |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — (AR-022 resolved) |
| 10 | Removal And Legacy | 10 | — (CR-14's timeout meaning removed) |
| 11 | Design Walk | 9.5 | AR-023 (Low) |

Overall: 9.95 / 10. Every category is at or above 9.5.

Round 8 (ARCH-REV-008):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (CR-13: the refused or failed root has a state and a recovery) |
| 2 | Data Contract And Persisted Data | 10 | — (`sharedRoot.missing`, additive) |
| 3 | Data-Flow Spines | 10 | — (DS-B5's stop by uid) |
| 4 | Boundary Encapsulation | 10 | — (the name is made right without following it) |
| 5 | Ownership Overlap And Reuse | 10 | — (the mount point has one maker; presence has one owner, the running Linux) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-022 (Low) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-018 resolved) |

Overall: 9.95 / 10. Every category is at or above 9.5.

Round 7 (ARCH-REV-007):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (CR-10: the no-entry catalog is now a case of DS-B10) |
| 2 | Data Contract And Persisted Data | 10 | — (C-W1's allowlist and its checks) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — (CR-9: no desktop TCP listener) |
| 5 | Ownership Overlap And Reuse | 10 | — (Shared folders belong to Your AutoByteus, not the engine) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-021 (Low) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-018 (Low, carried) |

Overall: 9.9 / 10 (109 / 11). Every category is at or above 9.5.

Round 6 (ARCH-REV-006):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — (AR-019 resolved) |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-019 resolved) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — (AR-020 resolved) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-018 (Low, carried) |

Overall: 9.95 / 10. Every category is at or above 9.5. Round 5 scored 9.5.

Round 5 (ARCH-REV-005):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (IR4-F2's C-W2 order and the `list` channel hold) |
| 3 | Data-Flow Spines | 10 | — (IR4-F1, IR4-F3 spines hold) |
| 4 | Boundary Encapsulation | 8 | AR-019 (Medium: the wall; root writes into `vncuser`'s folder) |
| 5 | Ownership Overlap And Reuse | 8 | AR-019 (Medium: the sweep acts on `/mnt/wsl` and `/mnt/wslg`) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — (`windows-shared-folders:list`, `this-computer:addresses`) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-020 (Low) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-018 (Low, carried) |

Overall: 9.5 / 10 (105 / 11 = 9.55). Below the bar in categories 4 and 5 (AR-019).

Round 4 (ARCH-REV-004):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (AR-017 resolved) |
| 2 | Data Contract And Persisted Data | 10 | — (AR-016 item 1 resolved) |
| 3 | Data-Flow Spines | 10 | — (AR-015 resolved) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-015 resolved) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — (AR-016 item 3 resolved) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — (AR-016 item 4 resolved) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-018 (Low) |

Overall: 9.95 / 10. Every category is at or above 9.5. Round 3 scored 8.9.

Round 3 (ARCH-REV-003):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 8 | AR-017 (Medium) (AR-013 resolved) |
| 2 | Data Contract And Persisted Data | 8 | AR-016 (Medium: no field carries the mode) |
| 3 | Data-Flow Spines | 8 | AR-015 (Medium) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-015 (Medium: the fact's owner is the requested setting) |
| 6 | Dependency Graph | 10 | — (no new cross-folder edge) |
| 7 | Interface Boundaries | 8 | AR-016 (Medium: the restart action's channel) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-016 part 4 (the readers and components not named; counted once, under 2 and 7) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-016 (Medium: readiness and the first allow; the restart order) (AR-014 resolved) |

Overall: 8.9 / 10. Below the bar in categories 1, 2, 3, 5, 7, 9 and 11. Round 2 scored 9.7; the drop comes from the new networking answer, not from a regression of earlier fixes.

Round 2 (ARCH-REV-002):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 7 | AR-013 (High) |
| 2 | Data Contract And Persisted Data | 10 | — (AR-005, AR-006, AR-007 resolved) |
| 3 | Data-Flow Spines | 10 | — (AR-003, AR-009 resolved) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — (AR-008 resolved) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — (AR-011 resolved) |
| 11 | Design Walk | 9.5 | AR-014 (Low) |

Overall: 9.7 / 10. Below the bar in category 1 only. Round 1 scored 8.6.

## Classification

Round 11: none (`Pass`).

Round 10: `Design Impact` (AR-024; AR-025 Low). Not recurring: both are new in SR-029's step 0.

Round 9: none (`Pass`).

Round 8: none (`Pass`).

Round 7: none (`Pass`).

Round 6: none (`Pass`).

Round 5: `Design Impact` (AR-019). Not recurring: it is new in SR-015's start script.

Round 4: none (`Pass`).

Round 3: `Design Impact` (AR-015, AR-016), with one `Requirement Gap` (AR-017: the founder decides a Windows Docker node's phone access). None is recurring: AR-015…AR-017 are new in this round, in the design of DEC-019's answer.

Round 2: `Requirement Gap` (AR-013: what Windows offers for phone and remote access needs the founder's decision, then a design spine). Round 1: `Design Impact`. AR-001 included per-feature choices that are a `Requirement Gap` where they change what a Windows user sees. AR-002 is a `Requirement Gap` only if the Solution Designer chooses to change REQ-B1 instead of adding the step.

## Recommended Recipient

Round 11: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 10: Solution Designer (`Fail`).

Round 9: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 8: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 7: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 6: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 5: Solution Designer.

Round 4: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer. Earlier rounds: Solution Designer.

## Residual Risks

- B.14's open item, the drvfs mount namespace without systemd, has a decided fallback (`nsenter -t 1 -m`) and a check. Acceptable.
- AC-B2 (WSL off) needs an evidence decision. That is recorded in the design.
- Lima's 9p over drvfs performance is FU-792-03.
- UC-B6 is validated only with 800's `linux-x64` build.
- Mirrored mode connects both ways: the node can reach programs on the PC's `localhost`, as the Mac's embedded node can. DS-B12 records it. Docker Desktop and the user's own Linux under mirrored mode are checked in AC-B15.
- Whether mDNS (local-network visibility, `local-network-announcer.ts`) works through mirrored mode is untested. Add it to AC-B15 with AR-016 part 4.
- Suggestion (not a finding): `readAdmissionFacts` (l.165) can take the same NAT branch as `getNodeNetwork`, so both answers come from one fact. In NAT, only loopback arrives, so this changes no outcome.
- Suggestion (not a finding): AR-004's root step and `mountAll` both run as root at each Linux start, so one owner ("prepare the Linux", in `WindowsSharedFolders` or a sibling) could run them in one `wsl.exe -u root` call.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-011, SR-030 at `804f5292d2`). AR-024 and AR-025 are resolved; with ARCH-REV-010, AR-023, CR-17 and CR-18 are resolved. No finding is open.
- Material-Premise Gate: `Pass`.
- Score: overall 10 / 10; every category 10.
- Implementation notes (not findings):
  1. **The parser** (`windowsPortHolder.ts`): split each row on whitespace; take rows whose first field is `TCP`, whose second ends in `:<port>` exactly (not `:<port>` as a prefix of a longer port), and whose third is `0.0.0.0:0` or `[::]:0`; the pid is the last field and must be a positive integer. Run `netstat`/`tasklist` with `execFile` (no shell), `windowsHide`, a 5 s timeout and a small `maxBuffer`, and decode as bytes-tolerant text: only ASCII fields are read.
  2. **De-duplicate pids** across the IPv4 and IPv6 reads before calling `tasklist`, and cap them (8, as `parsePortOwners` does).
  3. **The override** honors the abort signal and runs once, with no 5 s retry loop: a Windows listener does not clear by waiting, and the guest's bind probe owns `TIME_WAIT`.
  4. **Log** what step 0 found (owners by name and pid, or "nothing", or the failed read) in one line, so API/E2E can read Restart Server after the switch and Restart AutoByteus with the VM held up from the log.
  5. **The accepted residual** (a failed read plus a real holder under NAT) can be one sentence in DS-B2 step 0 when the Solution Designer next touches it; nothing to build.
  6. **API/E2E** (DS-B12's recheck list) adds the refusal with a real Windows program on the port; a non-English Windows run is not required, since the parser tests cover the localized row.

## Round 10 Result (ARCH-REV-010, superseded)

- Review Decision: `Fail` (ARCH-REV-010, SR-029 at `69453a66e6`), `Design Impact`. AR-023 and CR-18 are resolved. CR-17's direction is right; its listener rule must not depend on Windows' display language, and a failed read needs a stated outcome (AR-024, Medium). AR-025 (Low) names the existing port-conflict contract.
- Material-Premise Gate: `Pass`. AR-024's trigger is a supported PC (REQ-B9 sets no language) and the case CR-17 keeps; `netstat`'s localized state column is documented (sources in Round 10).
- Score: overall 9.77 / 10. Category 11 = 8 (AR-024); category 5 = 9.5 (AR-025); every other category 10.
- For the next round: AR-024's response is a few sentences in DS-B2 step 0 plus three parser tests; AR-025 is one sentence. Nothing else needs to change.

## Round 9 Result (ARCH-REV-009, superseded)

- Review Decision: `Pass` (ARCH-REV-009, SR-026 at `9b5e510031`). CR-15, CR-16's rule and AR-022 are resolved. AR-023 (Low) can be fixed in passing.
- Material-Premise Gate: `Pass`. CR-15's premises, which CRR-011 held, are now measured (P-36 (a)–(d)).
- Score: overall 9.95 / 10. Category 11 = 9.5 (AR-023); every other category 10.
- Implementation notes (not findings):
  1. **The bind probe:** listen on exactly the host and port the server will use (`AUTOBYTEUS_BIND_HOST` or `0.0.0.0`) with Node's `net` server, the same socket options as the server's own bind, and close it before the server starts. Do not probe with a fixed `127.0.0.1`.
  2. **The bound:** take 150 s only when `AUTOBYTEUS_WSL_NETWORKING` is set, and log each `EADDRINUSE` retry once per few seconds, not every 250 ms.
  3. **CR-16:** keep the "launched, stop not requested" state in `WindowsServerManager` alone, and clear it only when `--stop` has run, so a second Quit does not repeat it.
  4. **API/E2E's recheck** (DS-B12): the NAT → mirrored transition, its retry, a quick reopen after a mirrored quit, and a reopen from clean. Add a Restart with the window open and the Phone access panel polling, so that the main process's transports (AR-023) are exercised too.

## Round 8 Result (ARCH-REV-008, superseded)

- Review Decision: `Pass` (ARCH-REV-008, SR-025 at `fcf137d2da`). CR-13 is resolved, as is CR-12's premise. AR-018 and AR-021 are resolved. AR-022 (Low) can be fixed in passing.
- Material-Premise Gate: `Pass`. CR-13's premises are measured (B-PC-007-link) and read (`ensureSharedRoot`'s `mkdir`); CR-12's is P-35.
- Score: overall 9.95 / 10. Category 9 = 9.5 (AR-022); every other category 10.
- Implementation notes (not findings):
  1. **One place for the flag.** Put `sharedRootFromHost` inside `ensureSharedRoot()`, so none of its five callers can `mkdir` on a WSL node: `view` l.96, `hostFolders` l.185, the resolve path l.204, a kept computer's start l.228, `refuseNested` l.331, the last reached by Add folder. Use the one mount-based presence check for the root wherever its presence decides something: `view`, `hostFolders`, a kept computer's start, and resolving `AutoByteus-Shared`. Then "not offered to a computer" holds on every path.
  2. **`/proc/self/mountinfo`:** compare the unescaped mount-point field (octal escapes such as `\040`) exactly with the path.
  3. **Other readers of `sharedRoot`:** `ComputerDialogs.vue` and `computersClient.ts` should not offer a missing root to a new or kept computer. Core refuses it anyway, so this matters only once 800's engine lands.
  4. **CR-12:** run the uid sweep in `--stop` only after the starter and supervisord have ended, and in `--start` before supervisord starts. Log what it ended (names only), so API/E2E's cold quit (`Stopped` within about 20 s) can be read from the log.
  5. **Base:** `origin/personal` is 1 commit ahead. Merge it before the next check run.

## Round 7 Result (ARCH-REV-007, superseded)

- Review Decision: `Pass` (ARCH-REV-007, SR-021 at `118ffd042b`). CR-9 and CR-10 are resolved. AR-018 and AR-021 (Low) can be fixed in passing.
- Material-Premise Gate: `Pass`. CR-9's premise, `base.conf`'s real contents, is now evidence (P-34). CR-10's no-entry catalog is the live state (B-PC-005).
- Score: overall 9.9 / 10. Category 9 = 9.5 (AR-021), category 11 = 9.5 (AR-018), every other category 10.
- Implementation notes (not findings):
  1. **CR-9, the listener check.** "The server's own" listeners include its descendants on `127.0.0.1`, for example a runtime CLI's sign-in callback listener, which a Mac's embedded node has too. Name each one, with its owner, in `check-archive.sh` and in AC-B14's evidence. A desktop program's listener, or anything on 9222, 9223, 5900 or 6080, still fails the check.
  2. **CR-9, the allowlist.** Compare program names exactly (`[program:<name>]`), and make the build fail on any difference in either direction.
  3. **CR-10, the fallback.**
     - `windowsEngineCardFallback` is for the card in the Windows own window only. It must not enter `extensionsStore`'s list, where `itemOf('computer-engine')`, Remove and DS-B10's reader would see a catalog entry that does not exist.
     - Shared folders render without an installed engine only in that window. 808's rule (DEC-034) stays for every other window.
  4. **Base:** `origin/personal` is 2 commits ahead (`6bcf695aef`, the workspace release version is now 1.5.16). Merge it before the next check run, and tell delivery for the beta.

## Round 6 Result (ARCH-REV-006, superseded)

- Review Decision: `Pass` (ARCH-REV-006, SR-016 at `1bb57fcd40`). AR-001…AR-017, AR-019, AR-020 and IR4-F1…F4 are resolved. AR-018 (Low) is open and can be fixed in passing.
- Material-Premise Gate: `Pass`. MP-6 is confirmed by P-33 and answered by AR-019's resolution.
- Score: overall 9.95 / 10. Category 11 = 9.5 (AR-018); every other category 10.
- Implementation notes (not findings):
  1. ARCH-REV-004's notes still apply:
     - `wslinfo` fails closed, and never fails the start;
     - `restartWsl` does not run during an update or a share change;
     - AC-B15's Allow step checks that the report and admission use the same network ID.
  2. `/mnt/[a-z]` is a shell glob. When nothing matches it stays literal, so loop over existing single-letter folders, and quote every path.
  3. The detach step and the share step both make mount points as root 0755. A folder that a failed share made is removed deepest first, never above `/mnt/<letter>`.
  4. Merge `origin/personal` (`de78c96233`, TESTING.md only) and follow its impact-analysis rule when you choose the tests.

## Round 5 Result (ARCH-REV-005, superseded)

- Review Decision: `Fail` (ARCH-REV-005, SR-015 at `3b7664c186`). IR4-F1…F4 are resolved. AR-019 (Medium) is open. AR-018 and AR-020 (Low) are open and can be fixed in passing.
- Material-Premise Gate: `Pass`. MP-6 (below) is Reachable.
- Score: overall 9.5 / 10.
  - 4 = 8 (AR-019)
  - 5 = 8 (AR-019)
  - 9 = 9.5 (AR-020)
  - 11 = 9.5 (AR-018)
  - every other category 10
- Notes: The IR-004 answers are sound: the stdin handoff, the desktop-only supervisord, the starter as the one owner of the running package, and C-W2's narrow-first order. One bounded correction to the start script remains, its scope and its pid file. After that, the package is at a Pass.

### MP-6: root's start script reaches paths it does not own

- Basis: Contract and Operational.
  - WSL makes `/mnt/wsl` a space shared by all distributions (since build 19018). Docker Desktop bind-mounts through it, and `wsl --mount` attaches disks under it.
  - WSLg mounts `/mnt/wslg` in every Linux (P-28 already handled its `/tmp/.X11-unix`).
  - DS-B2 makes `/run/autobyteus` `vncuser`'s, mode 0700, and has root write `starter.pid` there.
  - DS-B2 says a restart without the Linux stopping keeps the session (P-23, P-26).
- Forward paths:
  1. Any start → the detach step → `find /mnt … -delete` descends into `/mnt/wsl` and `/mnt/wslg` → empty folders of other distributions, Docker Desktop or an attached disk are deleted.
  2. An agent's command, as `vncuser`, replaces `/run/autobyteus/starter.pid` with a symlink → the user presses Restart (DS-B5 then DS-B2, same session) → root writes its pid through the link. `--stop` also signals whatever pid the file holds.
- Reachability: `Reachable`. Both are ordinary starts. Agents run commands as `vncuser` by design (DEC-018). The founder runs Docker Desktop (P-30). Whether `/mnt/wsl` exists with automount off is worth one listing of `/proc/self/mounts` on the test Linux. The fix is the same either way.
- Response: AR-019.

## Round 4 Result (ARCH-REV-004, superseded)

- Review Decision: `Pass` (ARCH-REV-004, SR-013 at `ec40df59a9`). AR-001…AR-017 are resolved. AR-018 (Low) is open and can be fixed in passing.
- Material-Premise Gate: `Pass`. MP-5 is answered by AR-015's resolution (P-31).
- Score: overall 9.95 / 10. Category 11 = 9.5 (AR-018); every other category 10.
- Implementation notes (not findings):
  1. ARCH-REV-002's notes 1–4 are in the design (DS-B2, DS-B5, C-W1, B.9). Follow them as written there.
  2. `autobyteus-wsl-start`'s mode read must fail closed. Treat a missing `wslinfo`, a non-zero exit, or any output other than exactly `mirrored` (after trimming) as NAT. It must never fail the start.
  3. `restartWsl` must not run while an update (DS-B4) or a share change (DS-B3) is in progress, the same as `restart-server`. A busy answer can reuse the existing status, or `STOP_FAILED` with a detail.
  4. The mirrored network's ID (`localNetworkIdFor(defaultRoute.gatewayHardwareAddress)`) is read inside the Linux. AC-B15's Allow step is the check that the report and admission agree on it under mirrored mode.

## Round 3 Result (ARCH-REV-003, superseded)

- Review Decision: `Fail` (ARCH-REV-003, SR-012 at `d6f885f37f`). AR-013 and AR-014 are resolved; implementation notes 1–4 are taken. AR-015, AR-016 and AR-017 are open.
- Material-Premise Gate: `Pass`. MP-5 (below) is Reachable.
- Score: overall 8.9 / 10.
  - 1 = 8 (AR-017)
  - 2 = 8 (AR-016)
  - 3 = 8 (AR-015)
  - 5 = 8 (AR-015)
  - 7 = 8 (AR-016)
  - 9 = 9.5 (AR-016 part 4)
  - 11 = 8 (AR-016)
  - 4, 6, 8, 10 = 10
- Notes: DEC-019's direction is right and small. What remains is where the mode comes from (the running Linux, not the file), the panel rules that follow from the PC not reaching its own mirrored address, the restart order, and one decision for Windows Docker nodes. All are in DS-B12's area, and none needs new networking code.

### MP-5: the requested mode and the running mode differ

- Basis: Contract and Operational.
  - WSL 2 runs all of a user's distributions in one VM. `.wslconfig` changes apply when that VM restarts (Microsoft's WSL config page; P-30 needed `wsl --shutdown`).
  - On builds without the feature, WSL falls back to NAT and only warns (microsoft/WSL issues: "Mirrored networking mode is not supported").
  - Inside the Linux, `wslinfo --networking-mode` prints the running mode (`nat` or `mirrored`).
- Forward path: the user follows DS-B12 step 1 → reopens AutoByteus while his Ubuntu or Docker Desktop keeps WSL's VM up (or his build lacks the feature) → `WindowsServerManager` reads `mirrored` from the file → the node binds `0.0.0.0` with `AUTOBYTEUS_WSL_NETWORKING=mirrored` → `node-network-service` reports `eth0 172.x` as the local network → Phone access offers it.
- Reachability: `Reachable`. The steps are the product's own, and the founder runs Docker Desktop and Ubuntu (P-30).
- Response: AR-015.

## Round 2 Result (ARCH-REV-002, superseded)

- Review Decision: `Fail` (ARCH-REV-002, SR-011 at `2500a020fe`). AR-001…AR-012 are resolved.
- Material-Premise Gate: `Pass`. MP-1 is confirmed by P-25; MP-4 (below) is Reachable.
- Score: overall 9.7 / 10.
  - 1 = 7 (AR-013)
  - 11 = 9.5 (AR-014)
  - every other category 10
- Notes: The remaining blocker is one passing-through use case: reaching the node from phones and other computers. Once the founder decides it and the design carries it, the package is close to a Pass. AR-014 and implementation notes 1–4 can be fixed in passing.

### MP-4: a WSL 2 Linux's listener is not reachable from the LAN

- Basis: Contract and Operational.
  - In WSL's default NAT mode, Windows forwards its `localhost` to the Linux, not its LAN addresses (P-21; Microsoft's WSL networking page).
  - The design binds the server to `127.0.0.1` (C-W1 env).
  - The node's interface facts are the Linux's.
- Forward path: the user opens Phone access in the window → the panel lists this node's local-network and Tailscale ways from the node's facts → the phone tries the WSL subnet address → it gets nothing.
- Reachability: `Reachable`. Phone access is an existing feature of the embedded window.
- Response: AR-013.
