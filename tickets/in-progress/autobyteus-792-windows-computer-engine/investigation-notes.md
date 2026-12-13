# Investigation Notes — autobyteus-792

## Bootstrap

- 2026-12-12: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine`, branch `codex/autobyteus-792-windows-computer-engine`, base `origin/personal` @ `a8d348cd22` (contains the 790 fix `52c5b43c49` and 770's archive). Finalization target: `personal`.

## Facts received (PM, 2026-12-12; not yet re-checked)

- The Windows desktop app did not start since stable 1.5.9 (a 250 ms timer in ServerProcessShutdown); fixed in personal `52c5b43c49`, not released; found on GitHub Windows runners (run 48833898422); the published beta.5 installer check passed (run 48900150553).
- Linux (autobyteus-800): Phase 1 done on ryan-ai-linux: works with 770's design, no contract change; QEMU/KVM; 9p; one install step per distribution named on the card; DEC-008 "shared folder strictly inside a root" proposed (touches `computer-folders.ts`).
- The founder's Mac is an M1 Max: no nested virtualization; a Windows VM needs a licence.

## Sources To Read

- `tickets/done/autobyteus-770-computers-without-docker/` (contract, design, FU-770-05)
- `tickets/in-progress/autobyteus-790-windows-start-failure/` (Windows start failure, runner method, LIC-001)

## Supplements

| Supplement | Purpose | Owner | Related | Status | Approval applies |
| --- | --- | --- | --- | --- | --- |
| `product-design-brief.md` | Product Design request for the Windows first-run experience (founder's request 2026-12-12) | Solution Designer (brief); the design result is Product-owned | DEC-001, DEC-002 | Sent 2026-12-12 to `/product_team` (team run `product_team_c0acd21ce94f4b8b9281762e4a67ce59`, coordinator `product_ui_ux_designer_ba0a768f6ef549e2a44a1c8e4183bcc4`) | Yes, once the founder approves the design |

## Test environment (2026-12-12, sources)

- The founder's Mac (M1 Max) cannot run WSL2 inside a Windows VM: no nested virtualization; a Windows VM also needs a licence (PM, 790 LIC-001).
- GitHub's standard Windows runners: WSL 1 only by default; current WSL is a Store app that needs a logged-in user while runners run as a service (Ubuntu WSL docs, "Run your own WSL GitHub workflow for Ubuntu on Azure"); nested virtualization not enabled on standard Windows runners (runner-images discussion #7191); GitHub announced nested virtualization for larger runners (2023; current Windows support unconfirmed). So the WSL2 steps need a real Windows PC, a self-hosted Windows runner, or a cloud Windows VM with nested virtualization.

## Part A: the setup record read (2026-12-13)

- Source: `autobyteus-extensions` `origin/main` `43c5911aff`, `computer-engine/server/index.mjs`. `readStamp` l. 229-240 catches every error and returns null. `install` l. 499-515: no stamp → `clearUnfinished` → `deleteVm` (l. 360-365: `limactl stop --force`, `delete --force`, `rm instance`); with a stamp it downloads `PROGRAMS.map(pins)`, all three. `download` l. 384 skips a present file with the right SHA-256. `status` l. 622 and `start` l. 565 use `setUpStamp`.
- Found by the Linux Solution Designer (static review, via the PMs, 2026-12-13); confirmed here by reading the code. Established by reading; the unit tests in Part A will reproduce it.
- Size: about 490 effective lines now (non-blank, non-comment; bound 600, 808 SR-025).

## The founder's Windows PC (DEC-003; read-only checks over SSH, 2026-12-13)

- Host `autobyteus-windows` (192.168.2.137), user `desktop-2scelki\happy`. The founder ran the setup script: OpenSSH Server, only the agent's key, password login off, the firewall rule set to LocalSubnet.
- Windows 11 Home 23H2, build 22631, 64-bit; Intel i5-9300H; 15.9 GB RAM; `HypervisorPresent` True (WSL 2 running, so `VirtualizationFirmwareEnabled` reads False).
- WSL 2.6.3.0, kernel 6.6.87.2-1, WSLg 1.0.71. Distributions: `Ubuntu` (Running, 2, default) and `docker-desktop` (Stopped, 2), so Docker Desktop is installed. `wsl.exe` output over SSH is UTF-16; `$env:WSL_UTF8=1` makes it readable.
- Disks: C: 95.9 GB used and 18.7 GB free; D: 29.7 GB used and 140.2 GB free. Docker Desktop's `docker_data.vhdx` is 12.5 GB on C:.
- More read-only checks (2026-12-13):
  - `happy` is in Administrators, and the SSH session is elevated (an admin key). The app itself runs unelevated.
  - There is no `%USERPROFILE%\.wslconfig`, so WSL defaults apply (NAT networking, localhost forwarding).
  - Windows features: `VirtualMachinePlatform` and `Microsoft-Windows-Subsystem-Linux` are enabled (1); `HypervisorPlatform` is disabled (2).
  - WSL is the Store package 2.6.3.0. The Ubuntu disk is at `C:\Users\happy\AppData\Local\wsl\{a0e76c5d…}`, Docker Desktop's at `C:\Users\happy\AppData\Local\Docker\wsl\main`.
  - AutoByteus is installed at `%LOCALAPPDATA%\Programs\AutoByteus` and **running** (7 processes). It is the founder's and is never touched.
  - D: holds the founder's folders `D:\autobyteus` (an old source checkout) and `D:\autobyteus-org`. They are never touched; test data goes in a new folder of our own.
  - Not testable on this PC: turning WSL on for the first time, because it is already on. Microsoft documents that `wsl --install` needs an administrator and a restart; this is to be cited in the recommendation.
