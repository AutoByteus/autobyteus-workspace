# Phase B test report: the published Computer Engine 1.0.0 on a real Mac

Task autobyteus-801, 2026-12-15, Delivery Engineer. Every number below comes from a file under `evidence/phase-b/`; the file is named in the last column of each table or in the line under it.

## What this test is, and what it is not

- **App:** the released AutoByteus **v1.5.17** DMG for macOS arm64 (`AutoByteus_personal_macos-arm64-1.5.17.dmg`, 402,916,160 bytes, SHA-256 `a851f11d66b2873ad6ded4808b98ae44bbc5747ee82e6cbcb997568781cf5f2c`, equal to GitHub's digest). `codesign` valid, `spctl` accepted as Notarized Developer ID (YU ZHENG 7Y86YBQ7B4), stapler OK. The copy ran from a scratch folder, never from `/Applications`.
- **Catalog:** the real public catalog (`extensions-catalog.json`, 5,208 bytes) that the app downloaded itself. No catalog override reached the instance (no environment variable, no key in `server-data/.env`).
- **Isolation:** one isolated instance (`iso-54811-ac7c`, control port 54811, server port 54812, data root `/private/tmp/ab801i`, started with `node autobyteus-web/scripts/isolated-app/cli.mjs start` under `env -i`). It ran on the **existing Apple silicon account**, macOS 26.5.2, 10 cores, 64 GiB.
- **The existing account is not proof of a clean-account install.** This account already has Docker Desktop, Homebrew tools, a populated `~/.docker` and earlier app runs. A new Mac user, a Mac without Rosetta or developer tools, or a managed Mac (MDM, Gatekeeper policy) was not tested.
- **Not touched:** the founder's live app (`/Applications/AutoByteus.app`, beta), Docker Desktop and its VM (pid 15163, running two days before the test and after it), other nodes, keys, the desktop release of team 843.
- **Machine load** (the founder's rule): `uptime` recorded at every step; I never waited for a quiet moment. Load averages during the run were 26 to 65 on 10 cores (63 at the start). One heavy job at a time; one browser probe at a time.
- **Driver:** the app's own window was driven through its Chromium debugging port by `evidence/tools/ext-driver.mjs` (clicks the real buttons, reads the real card text, saves JSON and PNG). The engine's own Docker was read through `evidence/tools/edocker.sh` (the engine socket only).

## Result 1: does the Computer Engine card show in the isolated v1.5.17 instance?

**Yes.** `evidence/phase-b/02-card-before-install.json` and `.png`:

- Settings → Extensions page header: "Extensions of Embedded Node · this computer". No offline or unverified note.
- Four cards: Voice Input 1.0.0, **Computer Engine 1.0.0**, then under NETWORK PROVIDERS Tailscale 1.1.0 and Your VPN 1.0.0, all "Not installed".
- The card appeared **3.0 s** after the page opened (first card or note at 0.5 s).
- Exact state and text of the card: `Computer Engine 1.0.0` · `Not installed` · "Runs computers for you and your agents in a small Linux virtual machine on this computer, without Docker Desktop. Downloads about 1 GB on Mac or 0.90 GiB on Linux when installed, then uses about 4 GB of disk; computers' images grow it, to 100 GB at most, and Remove frees it all. Each kind of computer downloads its image the first time (about 1.2 GB, or 2.3 GB with AutoByteus). No administrator password is needed on Mac. On Linux you need QEMU and KVM. Install shows what's missing and how to add it. Remove leaves QEMU packages installed. You can uninstall them separately with your distribution's package manager." · button **Install**, enabled.

## Result 2: the timings

Measured from the app's own state changes, the engine's Docker event stream (`docker events` on the engine socket, nanosecond stamps) and the Lima host-agent log. Two fresh-engine samples (first install and a reinstall after Remove).

| Step | First sample | Second sample | Evidence |
| --- | --- | --- | --- |
| **Install**, click to card "On" | **154.3 s** | **155.0 s** | `03-install.json`, `22-reinstall.json`, `24-install-phase-durations.txt` |
| of which: package 3.1 s, Lima 2.3.1 8.1 s, Ubuntu 26.04 image **109.5 s** (105.9 s), Docker Engine 6.1 s, Docker CLI 2.0 s, create the VM 18.0 s (18.1 s), set up Docker 7.1 s (6.1 s) | | | `24-install-phase-durations.txt` |
| **Engine start to ready**: VM start to the guest agent | about 8 s (VZ start 16:40:08, SSH 16:40:15, agent 16:40:16) | 6 s (17:51:20 to 17:51:26) | `08-lima-host-agent-boot-milestones.txt`, `23-first-computer-after-reinstall-timing.txt` |
| Engine start to a computer ready, image already present (Start of a stopped computer, engine off) | **10.7 s** | | `16-warm-start-cel-one.json` |
| **First computer** (card "New computer", kept, plain kind): submit to Chromium answering | **134.1 s** (16:40:07.9 to 16:42:22.06) | **132.8 s** | `08-first-computer-docker-events.txt`, `23-first-computer-after-reinstall-timing.txt` |
| of which the image pull of `autobyteus/chrome-vnc` | about 118 s (ended 16:42:15.5) | 127.3 s | the same |
| of which container create/start to Chromium | 1.9 s (probe exits 7, 7, 7, then 0) | 1.9 s | `08-first-computer-docker-events.txt` |
| **Second computer** (engine running) | **2.27 s** | | `11-second-computer-docker-events.raw.txt` |
| Third computer, with AutoByteus-Shared ticked | 2.08 s | | `12-third-computer-docker-events.raw.txt` |
| Stop one computer / start it again | 1.84 s / 3.05 s | | `14-cel-one-stop.json`, `14-cel-one-start.json` |
| Stopping the other two computers | 2.6 s, 3.3 s | | `15-stop-*.json` |
| Engine stops after the last computer stops | SIGINT at once (16:46:05), VM stopped by 16:46:06, no `limactl` at 16:46:12 | | `15-host-agent-stop-lines.txt`, `15-engine-stop-after-last-computer.txt` |
| Turn Off with a computer running / Turn On | 3.25 s / 0.2 s | | `17-turn-off-with-a-computer-running.json`, `18-turn-on.json` |
| Remove (three kept computers present) | 1.42 s | | `20-remove.json` |
| Disk after install | 3.8 GB (engine 1.1 GB, `vm/c8ce75` 2.7 GB) | | `04-after-install-state.txt` |

**Not driven: the agent tool `create_computer`.** It needs a model run, a test-vault key and an agent definition, and the Task asked for the released app and its Extensions card. "First create_computer to ready" is therefore reported through the card's "New computer" form (the app's `POST /rest/computers`); whether the tool path differs in time was not measured here. The 770 evidence (CEL-03) measured 126.9 s for the first computer, a figure in the same range as the 132.8 to 134.1 s seen here. FU-801-06 asks for the tool path to be driven in 802.

## Walk-through: each item the Task listed

| Item | Result | Evidence |
| --- | --- | --- |
| Settings → Extensions card | Shown, "Not installed", Install enabled (Result 1) | `02-*` |
| Install to On | Succeeded, 154.3 s; no administrator prompt, no blocking dialog. The node log shows it installed from the public package URL and "package verified: its SHA-256 matches the signed list of extensions". Card text after: "On · Stopped: starts when a computer starts", with Show settings, View log, Remove | `03-install.json`, `05-card-after-install.json`, `08-extension.log.after-first-computer.txt` |
| Startup of the real VM | Lima 2.3.1, Apple Virtualization (vz) with virtiofs, rootful Docker Engine 29.10.2, Ubuntu 26.04 guest. Starts on the first computer, not at Install | `08-lima-host-agent-boot-milestones.txt` |
| Computer creation and use | Container is Ubuntu 24.04.5, Linux 7.0.0-44 aarch64, Chromium 156.0.8078.129, limits 6 GiB and 4 CPUs. A file written in the computer's workspace appears on the Mac, owned by the Mac user. The desktop streams in Chat → Computers ("Connected · View only"), screenshot saved | `10-first-computer-in-use.txt`, `08-first-computer-ready-in-chat-computers-tab.png` |
| Folder sharing | AutoByteus-Shared ticked on `cel-three`: bind-mounted at `/home/autobyteus/shared/autobyteus-shared`, **read only** (`rw=false`). The host file is readable inside; a write is refused ("Read-only file system"); nothing was written on the Mac. `cel-two` (no folder ticked) has no shared mount. The form offers only the whole "AutoByteus-Shared (Read)" entry. The native "Add folder" picker was not used, since it is a native prompt | `13-folder-sharing.txt` |
| Stop / restart | Passed (timings above); the engine VM stops by itself when the last computer stops | `14-*`, `15-*`, `16-*` |
| Turn off / remove | Turn Off with a computer running: 3.25 s, no `limactl`, no socket, `state.json` `enabled:false`, panel says "Turn the Computer Engine on to use shared folders and computers.". Turn On brings the card back; the three kept computers come back "Stopped". Remove: Removing, then Not installed, 1.42 s | `17-*`, `18-*`, `20-*`, `21-after-remove.txt` |
| Reinstall after Remove | Passed, 155.0 s; first computer 132.8 s | `22-*`, `23-*` |
| Node restart | The card came back On; the Shared folders panel worked | `07-*` |
| Quit the app with a computer running | `isolated-app stop` finished with `forced:false`; `limactl` count 0, no instance process, ports 54811 and 54812 released; only the founder's pre-existing VM pid 15163 remained | `25-quit-app-with-computer-running.txt`, `25-instance-stop.json` |

## Quarantine, permissions and macOS prompts

- No `com.apple.quarantine` on any program or image the engine downloaded (only `com.apple.provenance`).
- The downloaded `limactl` is ad-hoc signed with network client/server and virtualization entitlements. `amfid` writes an informational line on each launch ("adhoc signed or signed by an unknown certificate chain"); nothing was blocked and the VM ran. No Gatekeeper or privacy (TCC) message names the engine's programs. No administrator password was asked for, and Install, the first start and every computer finished without anyone answering a dialog. (`19-gatekeeper-tcc-check.txt`)
- Nothing under `~/.lima` (absent before and after); `~/.docker` unchanged except its parent folder's modification time.

## Problems found

All are in `follow-ups.md`; none was fixed here. The two that belong to this test are:

- **FU-801-05:** the isolated launcher forwards the real `HOME`; opening the Shared folders panel made an empty `~/AutoByteus-Shared` in the founder's home. I moved the test to a throwaway `HOME`, removed the empty folder with `rmdir`, and confirmed it absent at the end. No data was read or written.
- **FU-801-06:** the first computer waits about 2 minutes for its image after Install.

The data root has to be at most 65 bytes on macOS; the default isolated root is about 90 bytes and the engine would refuse to install there, so I used `/private/tmp/ab801i` (also in FU-801-05).

## Not tested (state this to the founder)

- A clean Mac account or a different Mac (Intel Macs are not offered the engine: the entry lists `darwin-arm64` and `linux-x64` only).
- Windows (the catalog entry also reaches Windows through WSL; FU-801-01) and Linux x64.
- **The live E2E suites (the Task says "computer creation/use and suites").** I did not run them. `autobyteus-server-ts/tests/e2e/computers/*-live.e2e.test.ts` (CEL-01 to CEL-13, QR-001, and the others in that folder) start a node **built from source** in a worktree, install the engine from a **test-signed catalog and a locally packed copy** of the package (`COMPUTER_ENGINE_LIVE_E2E_PACKAGE`), need a test disk and `pnpm -C autobyteus-server-ts build` (this worktree has no `node_modules`), so they cannot test the published package or the released app that the Task asks for. The by-hand walk-through above covers the same ground on the released parts (install, create and use, shared folder, stop and restart, off and on, Remove, quit with a computer running); it does not cover the suites' interrupted-install, update and Remove-while-booting cases (CEL-07, CEL-09 to CEL-13). If the founder wants them, they can run against the tagged package folder (`computer-engine-v1.0.0`); say so and I or the 802 team will run them.
- The agent tool path (`create_computer`, `run_in_computer`), the "AutoByteus" computer kind (2.3 GB image), temporary computers, Update to a newer engine version, a catalog with a bad signature.
- The native "Add folder" picker.

## Cleanup (confirmed at 17:54 local, `evidence/phase-b/27-final-cleanup-check.txt`)

- Engine and app stopped; `limactl` count 0; the only Virtualization VM is the founder's pre-existing pid 15163.
- `/private/tmp/ab801i` (data root), `/private/tmp/ab801h` (throwaway home), the scratch app copy, the DMG and its mount are removed; `hdiutil info` shows no image of mine; `isolated-app list` is empty.
- `~/.lima` absent; `~/AutoByteus-Shared` absent; no new folder in `~/`.
- The three computers' workspace folders (`computers/<id>/workspace`) stay by design after Remove; they were inside the removed data root.
