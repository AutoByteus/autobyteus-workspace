# Windows clean-machine check (before the stable Windows release)

Plan for FU-792-11, with FU-792-12's parts that the same machine can cover. Requested by the founder (2026-12-14, through `/code_reviewer`): a complete clean-machine test from a beta installer to a reinstall. Corrected with `/api_e2e_engineer`'s planning answer (2026-12-14). Owner of the plan: Solution Designer. Who runs it: the team (path A) or the founder (path B); the steps are the same.

## The machine

- **Windows 11 x64**, fresh (Home or Pro on a spare PC; Enterprise on a cloud VM, path A): a spare PC reset to factory settings, or a virtual machine whose host offers **nested virtualization** (for example a cloud VM size that supports it). Not Windows Sandbox: it has no WSL.
- **WSL off** at the start (`wsl --status` says it is not installed, or the "Windows Subsystem for Linux" and "Virtual Machine Platform" features are off).
- Virtualization on in the firmware (Task Manager → Performance → CPU: "Virtualization: Enabled"; in a VM, nested virtualization on).
- Not the founder's current PC (his Ubuntu, Docker Desktop and test distributions would break when WSL is turned off, and an uninstall risks his data).
- **A second drive is required** (it shows the drive choice and keeps C: small); without one, Your AutoByteus goes on C: and the "C: changes by less than 1 GB" check does not apply. At least 20 GB free.
- **Run everything as a second, ordinary administrator account**, not the built-in Administrator (which gets no permission prompts, so steps 1-2 would prove nothing).
- Record whether Smart App Control is on (Windows Security → App & browser control).
- A phone, or a second computer, on the same Wi-Fi for step 4 (a cloud VM has no shared Wi-Fi: there step 4 checks only that the setup card's steps work and the node reports the VM's address).

## Record for every step

Date and time, the build version, a screenshot of each screen, the step's time, and anything that differs from "Expected". Free space on C: and on the chosen drive before step 1 and after steps 3, 6 and 7.

## Steps

0. **Make the PC look new to AutoByteus (DEC-030; the founder's own PC).**
   - **Back up first; these deletions cannot be undone.** `wsl --export Ubuntu D:\backup\ubuntu.tar` for Ubuntu. Removing `docker-desktop` or uninstalling Docker Desktop deletes **every Docker image, container and volume, including the Docker nodes' data**: keep Docker Desktop and its data unless they are not needed. Back up `%USERPROFILE%\.autobyteus` (the old native AutoByteus data).
   - Uninstall the old AutoByteus app (Apps → AutoByteus).
   - In an administrator terminal: `wsl --shutdown`; `dism.exe /online /disable-feature /featurename:VirtualMachinePlatform /norestart`; `dism.exe /online /disable-feature /featurename:Microsoft-Windows-Subsystem-Linux /norestart`; uninstall the "Windows Subsystem for Linux" app (Apps); restart the PC.
   - Check: `wsl --status` fails or says WSL is not installed. Other Linux distributions need not be removed: AutoByteus never uses them.
   - The team's test distributions `autobyteus-proto` and `autobyteus-test` were already removed (2026-12-14).

1. **Install the beta.** Download `AutoByteus-…-windows-x64.exe` from the beta release **with the browser on that machine** (a copied file skips SmartScreen). Expected: the installer runs without administrator rights; a Start menu and desktop shortcut exist. **The installer is not code-signed today** (API/E2E: empty certificate table in v1.5.16 and v1.5.17-beta.1): record SmartScreen's "unknown publisher" warning and, if Smart App Control is on, that it blocks the app. If signing is added first (its own Task), expect the publisher's name instead.
2. **First start with WSL off (AC-B2).** Open AutoByteus. Expected: the setup checks pass (Windows 11, x64, virtualization); the drive choice; "Turn on WSL (Windows Subsystem for Linux)" with its line; Windows' own permission prompt; answer **No** to the prompt once and check the screen, then Try again and Yes; "Restart now"; after sign-in AutoByteus continues by itself (or on opening it again) and downloads and sets up; it ends at Settings → Extensions → Computer Engine with Your AutoByteus Running on the chosen drive (AC-B1). C: changes by less than 1 GB for AutoByteus's own setup; Windows turning WSL on takes another 2-2.5 GB of C: (FU-792-11, 840-V3).
3. **Normal use (AC-B5, AC-B13, AC-B14).** Create an agent and send a message (a test key or the scripted runtime; no personal key). Open a file in Files. Add a shared folder and pick a workspace inside it; a folder outside is refused with the "share it first" line. Drop a file on the chat. Open Your AutoByteus's screen in Computers. Quit, then reopen: it answers in about 15 s, with the data kept. Restart (Your AutoByteus ⋯ → Restart).
3a. **Restart Windows** after setup, sign in, open AutoByteus. Expected: it answers, data kept. (No test round has rebooted a PC yet.) After step 4, repeat once: Phone access still works.
4. **Phone access (AC-B15).** Settings → Phone access: the setup card's steps (copy each command, run it in an administrator terminal as the card says), "Restart WSL and AutoByteus" (about two minutes the first time, with its note). Expected: the PC's Wi-Fi address is offered; a phone on the same Wi-Fi pairs and connects. Then Restart Server and quit/reopen still work.
5. **Update to a newer beta (AC-B5).** Turn on Settings → Updates → "Receive beta updates" first (the channel defaults to stable). With a newer beta published, let the app update itself. Expected: the app updates; on opening, "Updating AutoByteus to {version}…", then Your AutoByteus runs the new version with the agent, its messages and the shared folder kept.
6. **Uninstall, "Remove" (AC-B10).** Apps → AutoByteus → Uninstall → Remove. Expected gone: the `AutoByteus` distribution (`wsl -l -v`), `<drive>:\AutoByteus`, the app folder `%LOCALAPPDATA%\Programs\AutoByteus`, its shortcuts and its Apps entry, the shared-folder record. Check and record what stays (see "Decisions" for what should): `%APPDATA%\AutoByteus`, `%USERPROFILE%\AutoByteus-Shared`, `%USERPROFILE%\.wslconfig`, the Hyper-V firewall rule (`Get-NetFirewallHyperVRule`), the WSL feature.
7. **Reinstall.** Install the newer beta. Expected: a fresh first start (WSL is already on, so no restart), ending Running. Record what the app remembers (Remove deletes only the shared-folder record from `%APPDATA%\AutoByteus`, so its settings stay).
8. **Uninstall, "Keep", then reinstall (AC-B10).** Check that the uninstall question defaults to Keep. Uninstall → Keep; install again. Expected: no new setup; Your AutoByteus opens with the data from step 7.

Optional on the same machine (FU-792-12): install Docker Desktop (test account) and a Tailscale test account; check that Docker Desktop starts in mirrored mode, a Docker node's Phone access shows the PC's addresses, Tailscale reaches Your AutoByteus, and another WSL Linux (automount on) keeps its `/mnt/c` while Your AutoByteus runs.

## Path A on a cloud VM (API/E2E's answer, 2026-12-14). Not taken (DEC-028)

- Azure `Standard_D4s_v5` (nested virtualization supported), Windows 11 Enterprise image, a second data disk, a small Linux helper VM as "another computer"; the fresh disk snapshotted so a step can rerun from clean. First check (under $1): WSL2 inside this VM, and driving the prompt and sign-in over Remote Desktop.
- Cost: about $0.35/h, about $3 for an 8-hour run plus about $1.20/day while stopped; expect under $10, approve up to $20. The resource group is deleted at the end.
- Needs from the founder: a qualifying Azure account (a new free trial is simplest; plain pay-as-you-go does not qualify for the Windows 11 image), one `az login` on the Mac typed by him (and OK to install the Azure CLI), the cost approval, two betas containing 792, and for step 3 a test model key with a spending limit (or OK to put a test-vault key on the throwaway VM).
- Cannot cover: a real phone on Wi-Fi and mDNS (the helper VM pairs as another computer instead; real Wi-Fi pairing already passed on his PC), sign-in at the keyboard after the restart (Remote Desktop instead), the virtualization-off case, Windows Home, Smart App Control as on a home PC, sleep/wake.

## Decisions before the run (the founder's)

- **Signing: decided, unsigned (DEC-027, the founder, 2026-12-14).** Not taken: (b) add code signing first as its own Task (Azure Artifact Signing $9.99/month, paid subscription, identity validation 1-30 business days; or a CA certificate; SmartScreen reputation still builds with downloads).
- **The path: decided, B (DEC-028), on his one Windows PC (DEC-029).** WSL is already on there, so step 2 skips turning WSL on and AC-B2 stays unproven. Installing the beta replaces his installed AutoByteus app; his old data in `%USERPROFILE%\.autobyteus`, his Ubuntu and Docker Desktop are not touched by install or uninstall. Step 4's "Restart WSL and AutoByteus" stops his Ubuntu and Docker Desktop once (they start again when he opens them).
- **What "Remove" removes** (decided within DEC-028; the Remove page's note naming the user-made settings is a later Task if wanted): Your AutoByteus's distribution and `<drive>:\AutoByteus` (its agents and data, as the uninstall question says), the app and the shared-folder record. It **keeps** `%USERPROFILE%\AutoByteus-Shared` (the user's own files), and it leaves `.wslconfig`, the firewall rule and the WSL feature, because the user made them; the uninstall's Remove page names them with the commands to remove them, as the setup card did.
- **Recording it in `TESTING.md`** as a release check before each stable Windows release (a project rule: the founder's yes).
