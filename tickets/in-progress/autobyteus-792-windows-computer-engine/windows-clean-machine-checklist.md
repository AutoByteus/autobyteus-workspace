# Windows clean-machine check (before the stable Windows release)

Plan for FU-792-11, with FU-792-12's parts that the same machine can cover. Requested by the founder (2026-12-14, through `/code_reviewer`): a complete clean-machine test from a signed beta installer to a reinstall. Owner of the plan: Solution Designer. Who runs it: the team (path A) or the founder (path B); the steps are the same.

## The machine

- **Windows 11 x64** (Home or Pro), fresh: a spare PC reset to factory settings, or a virtual machine whose host offers **nested virtualization** (for example a cloud VM size that supports it). Not Windows Sandbox: it has no WSL.
- **WSL off** at the start (`wsl --status` says it is not installed, or the "Windows Subsystem for Linux" and "Virtual Machine Platform" features are off).
- Virtualization on in the firmware (Task Manager → Performance → CPU: "Virtualization: Enabled"; in a VM, nested virtualization on).
- Not the founder's current PC (his Ubuntu, Docker Desktop and test distributions would break when WSL is turned off, and an uninstall risks his data).
- A second drive is optional (it shows the drive choice). At least 20 GB free.
- A phone, or a second computer, on the same Wi-Fi for step 4 (a cloud VM has no shared Wi-Fi: there step 4 checks only that the setup card's steps work and the node reports the VM's address).

## Record for every step

Date and time, the build version, a screenshot of each screen, the step's time, and anything that differs from "Expected". Free space on C: and on the chosen drive before step 1 and after steps 3, 6 and 7.

## Steps

1. **Install the signed beta.** Download `AutoByteus-…-windows-x64.exe` from the beta release. Expected: Windows shows the publisher; the installer runs without administrator rights; a Start menu and desktop shortcut exist.
2. **First start with WSL off (AC-B2).** Open AutoByteus. Expected: the setup checks pass (Windows 11, x64, virtualization); the drive choice; "Turn on WSL (Windows Subsystem for Linux)" with its line; Windows' own permission prompt; "Restart now"; after sign-in AutoByteus continues by itself (or on opening it again) and downloads and sets up; it ends at Settings → Extensions → Computer Engine with Your AutoByteus Running on the chosen drive (AC-B1). C: changes by less than 1 GB.
3. **Normal use (AC-B5, AC-B13, AC-B14).** Create an agent and send a message (a test key or the scripted runtime; no personal key). Open a file in Files. Add a shared folder and pick a workspace inside it; a folder outside is refused with the "share it first" line. Drop a file on the chat. Open Your AutoByteus's screen in Computers. Quit, then reopen: it answers in about 15 s, with the data kept. Restart (Your AutoByteus ⋯ → Restart).
4. **Phone access (AC-B15).** Settings → Phone access: the setup card's steps (copy each command, run it in an administrator terminal as the card says), "Restart WSL and AutoByteus" (about two minutes the first time, with its note). Expected: the PC's Wi-Fi address is offered; a phone on the same Wi-Fi pairs and connects. Then Restart Server and quit/reopen still work.
5. **Update to a newer beta (AC-B5).** With a newer beta published, let the app update itself. Expected: the app updates; on opening, "Updating AutoByteus to {version}…", then Your AutoByteus runs the new version with the agent, its messages and the shared folder kept.
6. **Uninstall, "Remove" (AC-B10).** Apps → AutoByteus → Uninstall → Remove. Expected gone: the `AutoByteus` distribution (`wsl -l -v`), `<drive>:\AutoByteus`, the app folder `%LOCALAPPDATA%\Programs\AutoByteus`, its shortcuts and its Apps entry, the shared-folder record. Check and record what stays (see "Decisions" for what should): `%APPDATA%\AutoByteus`, `%USERPROFILE%\AutoByteus-Shared`, `%USERPROFILE%\.wslconfig`, the Hyper-V firewall rule (`Get-NetFirewallHyperVRule`), the WSL feature.
7. **Reinstall.** Install the same beta again. Expected: a fresh first start (WSL is already on, so no restart), ending Running.
8. **Uninstall, "Keep", then reinstall (AC-B10).** Uninstall → Keep; install again. Expected: no new setup; Your AutoByteus opens with the data from step 7.

Optional on the same machine (FU-792-12): install Docker Desktop (test account) and a Tailscale test account; check that Docker Desktop starts in mirrored mode, a Docker node's Phone access shows the PC's addresses, Tailscale reaches Your AutoByteus, and another WSL Linux (automount on) keeps its `/mnt/c` while Your AutoByteus runs.

## Decisions before the run (the founder's)

- **The path:** A (the team gets a machine: likely a cloud VM with nested virtualization, a cost) or B (a beta is released and the founder runs this list on a spare PC).
- **What "Remove" removes** (recommended): Your AutoByteus's distribution and `<drive>:\AutoByteus` (its agents and data, as the uninstall question says), the app and the shared-folder record. It **keeps** `%USERPROFILE%\AutoByteus-Shared` (the user's own files), and it leaves `.wslconfig`, the firewall rule and the WSL feature, because the user made them; the uninstall's Remove page names them with the commands to remove them, as the setup card did.
- **Recording it in `TESTING.md`** as a release check before each stable Windows release (a project rule: the founder's yes).
