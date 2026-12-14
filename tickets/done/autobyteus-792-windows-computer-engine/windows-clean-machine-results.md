# Windows clean-machine check: results (FU-792-11)

Run by API/E2E on the founder's own PC (DEC-029), following [windows-clean-machine-checklist.md](windows-clean-machine-checklist.md). The founder did what needs a person: the installer's prompts, signing in after restarts, scanning the phone code. API/E2E did the rest over SSH and through the installed app's remote-debugging port. Evidence: [evidence/](evidence/), files `FU-792-11-*`. Date: 2026-12-14. Times are PC time (UTC+1).

- **Machine:** Windows 11 Home 10.0.22631 x64, `DESKTOP-2SCELKI`, his normal administrator account (not the built-in one), second drive D:, Smart App Control off, Wi-Fi.
- **Build:** v1.5.17-beta.2 (`c1610584f0`), unsigned; beta.3 from step 5.
- **Not a fresh PC:** WSL was turned off before the run; `D:\AutoByteus` already held his old source checkout (left alone).

## Summary

| Step | Result |
| --- | --- |
| 0 New-looking PC | Done |
| 1 Install | Pass, with two parts not observed (SmartScreen, install without administrator rights) |
| 2 First start with WSL off | **Fail**: "Restart now" does nothing (FU-792-14, fixed by 840). The rest of the path passed. "No" to the permission prompt: not tested yet |
| 3 Normal use | Pass; two faults outside the list (F1, F2) |
| 3a Restart Windows | Pass |
| 4 Phone access | Pass |
| 3a repeat after step 4 | Pass (phone connects and opens the run); two slownesses seen: F3 and the phone's opening screen |
| 5 Update to a newer beta | Updated to beta.3 with data kept, **but not by itself**: a permission prompt and the installer window needed him (840-F4) |
| 6 Uninstall, Remove | Pass; an empty program folder and the updater's 275 MB stay |
| 7 Reinstall | **Pass** with released beta.3 and WSL off again: "Restart now" restarted the PC and setup finished by itself. A permission prompt before the installer's first page is not explained |
| 8 Uninstall, Keep, reinstall | **Pass**: Keep is the default; it opens with the data and no setup (run by API/E2E; see the step) |

## Free space (GB)

| When | C: | D: |
| --- | --- | --- |
| Before step 1 (09:13) | 42.5 | 136.2 |
| After WSL was turned on (step 2) | 40.09 | - |
| After setup (step 2) | 40.07 | 129.77 |
| After step 4 (10:40; not read right after step 3) | 40.04 | 129.73 |
| After step 5 (11:46) | 40.22 | 129.13 |
| After step 6 (11:50) | 40.21 | 136.16 |
| Before step 7 (WSL off again) | 42.02 | 136.16 |
| After step 7 (12:54) | 39.96 | 129.77 |

C: fell by 2.4 GB while Windows installed WSL, and by 0.02 GB in AutoByteus' own setup. In step 7 it fell by 2.06 GB, WSL included. The checklist expects under 1 GB in total.

## Step 0: state before install (09:13)

`wsl --status` failed (exit 50); "Windows Subsystem for Linux" and "Virtual Machine Platform" were Disabled; no AutoByteus app, data, `.wslconfig` or shared folder. Evidence: `CM-0-state.log`.

## Step 1: install (about 09:20-09:22)

- Installed for all users to `D:\Program Files\AutoByteus` (his choice). Start menu and desktop shortcuts exist. `NotSigned`.
- **Differs:** the installer was downloaded with `curl.exe`, **not with the browser** (SHA-256 matched the release), so SmartScreen's warning was not exercised; I saw no SmartScreen dialog.
- **Differs:** because he chose "all users", "runs without administrator rights" was not observed. Plan: "only for me" in step 7.
- Evidence: `CM-2-timeline.log`.

## Step 2: first start with WSL off (09:22-10:02)

- Drive choice D:, "Turn on WSL", Windows' permission prompt answered Yes, WSL on by 09:24.
- **Not tested yet:** answering "No" and then "Try again". Plan: turn WSL off again before step 7.
- **Fail: "Restart now" did nothing** (FU-792-14: the app passed a text to `shutdown.exe` that it refuses). The 840 fix was run on this PC at 09:56:11 to request the restart (the button press was the only thing replaced).
- After sign-in (09:56:42) AutoByteus reopened by itself (09:57:03), downloaded (about 4 minutes), set up on D: (about 30 s) and was healthy at 10:02:19.
- Ends at Settings → Extensions: Your AutoByteus "used by this app", 6.1 GB on D:. The Computer Engine card says "Not available on this computer" (expected: not on Windows yet).
- Evidence: `CM-2-timeline.log`, `CM-2-1` to `CM-2-4` screenshots; the restart itself: 840's `API-840-06-real-restart.log`.

## Step 3: normal use (10:03-10:18)

| Item | Seen | Evidence |
| --- | --- | --- |
| Agent and message (stand-in model inside Your AutoByteus; no real key on the PC) | reply after 0.9 s | `CM-3-1` |
| Add a shared folder (Windows' folder picker) | added | `CM-3-3` |
| Workspace inside it (Browse) | run answers | `CM-3-results.log` |
| Folder outside it (Browse) | "Share this folder first" | `CM-3-2` |
| Open a file in Files | Windows content shown | `CM-3-4` |
| Drop files on the chat (drop sent to the app with real Windows paths, not a hand drag) | shared and unshared attached and sent | `CM-3-5` |
| Computers: Your AutoByteus's screen | "Connected · View only", desktop shown | `CM-3-6` |
| Quit (4.1 s), reopen | healthy after 8 s, data kept | `CM-3-7` |
| Restart (⋯ → Restart) | 7.6 s | `CM-3-results.log` |

## Step 3a: restart Windows (10:19-10:22)

Restarted; he signed in and opened AutoByteus at 10:22:15; healthy by 10:22:33; messages and shared folder kept. Evidence: `CM-3a-1`.

## Step 4: phone access (10:23-10:34)

- **Differs:** the card is at **Nodes → Phone Setup**, not Settings → Phone access.
- Card steps applied over SSH as administrator (same text): `.wslconfig` mirrored networking and the Hyper-V firewall rule `AutoByteus` (TCP 29695). "Restart WSL and AutoByteus": 2 min 5 s, with its note about other Linux programs and Docker Desktop.
- "Turn on, allow and show QR code": he scanned it; his phone showed the node Online and opened the run.
- "Restart Server": healthy again after 15.5 s. Quit and reopen: healthy after 13 s, data kept. After both, the Mac on the same network reached `http://192.168.2.137:29695/rest/health` (200).
- Evidence: `CM-4-results.log`, `CM-4-1` to `CM-4-4`.

## Step 3a repeat after step 4 (10:35-10:38)

Restarted (boot 10:37:00); he opened AutoByteus at 10:37:40; healthy at 10:37:55; the Mac reached it over the network (200); `.wslconfig` and the firewall rule unchanged. His phone connected and opened the run, and later showed the desktop under Computers.

- **Fail (F3): Computers was black for over 2 minutes** on the PC.
- **Slow once, cause unknown:** the phone stayed on "Connected to DESKTOP-2SCELKI, Opening your runs…" for a long while (10:40). Not reproduced: the same page from a Mac on the same network, paired as a temporary phone (revoked afterwards), showed the run list in 0.6 s, both warm and 13 s after the server started.

## Step 5: update to beta.3 (11:40-11:43, run by the founder)

- **Differs: the app did not update by itself**, although "Update automatically" is on and says "the app restarts by itself". A Windows permission prompt appeared at 11:41:07 (all-users install) and the installer window needed his clicks (840-F4, recorded by the Solution Designer).
- The installer then opened AutoByteus (`--updated`, 11:41:24). Your AutoByteus updated to 1.5.17-beta.3 in about 41 s.
- Kept: agent runs, messages, attached files, shared folder, paired phone, `.wslconfig`, firewall rule. C: 40.22 GB free, D: 129.13 GB free.
- Computers was black for 135 s again (F3). The update adds a server package only, so the desktop's start file from the installed image stays.
- Evidence: `CM-5-results.log`, `CM-5-1` to `CM-5-3`.

## Step 6: uninstall, Remove (11:50, about 12 s; the founder clicked, from Settings → Apps)

- The question is "Remove Your AutoByteus and all its data?" with **Yes** (remove) and **No** (keep); No is the default (`MB_DEFBUTTON2`). It appears after the uninstaller has already started deleting the app.
- **Gone:** the `AutoByteus` distribution, `D:\AutoByteus\Linux` and `\downloads` (7 GB), app files, both shortcuts, the Apps entry, the shared-folder record.
- **Kept:** his old source checkout in `D:\AutoByteus` (every folder's file count and size as before step 1), `%APPDATA%\AutoByteus`, `%USERPROFILE%\.autobyteus`, `AutoByteus-Shared` (empty), `.wslconfig`, the firewall rule, the WSL feature.
- **Differs:** an empty `D:\Program Files\AutoByteus` folder stays; `%LOCALAPPDATA%\autobyteus-updater` stays with 275 MB of downloaded installers.
- Evidence: `CM-6-1-before-uninstall.log`, `CM-6-2-after-uninstall.log`, `CM-6-3`, `CM-6-4`.

## Step 7: reinstall (12:44-12:54, the founder installed)

WSL was turned off again first (restart 11:54), so this also repeats step 2 with a released build that has 840 part 1.

- **Differs:** API/E2E put beta.3 in his Downloads folder with `curl.exe` (SHA-256 `97e91c3bd23be1a1d5cb90e70812345215a90f782941ea36b9acb64c5a80fc2f` matched the release) and added the internet mark a browser adds. Not a browser download; SmartScreen's warning was not observed.
- **Not explained:** a Windows permission prompt was on screen from about 12:45:37, before the installer's first page (two black screenshots, `consent.exe` running). The installer's manifest asks for no elevation (`asInvoker`), and its code asks only when "all users" is chosen or for a silent update of an all-users install. So "runs without administrator rights" is still not shown.
- He chose "Only for me". The proposed folder was `%LOCALAPPDATA%\Programs\AutoByteus`; he picked `D:\Program Files\AutoByteus`.
- First open 12:47:01: drive D:, "Turn on WSL", Windows' permission prompt, WSL installing by 12:47:11; "Restart now" on screen at 12:47:27.
- **"Restart now" restarted the PC** (event 1074 at 12:47:29, `shutdown.exe`). After sign-in AutoByteus opened by itself (12:48:51) with "Welcome back. Setup continues.", downloaded 2.43 GB, set up on D: and showed Running (1.5.17-beta.3, 6.1 GB on D:) by 12:54.
- What the app remembered after "Remove": the beta channel (its updater looked for 1.5.17-beta.3). The shared folder added in step 3 was gone, as expected.
- Evidence: `CM-7-1-restart-now.log`, `CM-7-2` to `CM-7-4`.

## Step 8: uninstall, Keep, reinstall (13:05-13:09, run by API/E2E)

- **Differs:** API/E2E started the uninstaller on his desktop and answered it; he did not click. The program installed then was the per-user install updated to autobyteus-840's test build (840's update check ran after step 7), not released beta.3. Released beta.3's own uninstaller showed the same question with No as the default in step 6.
- The question defaults to **No** (keep); Enter accepted it. Gone: the app files and the Apps entry. Kept: the `AutoByteus` distribution, `D:\AutoByteus\Linux` and `\downloads`, the shared-folder record, `AutoByteus-Shared`, `.wslconfig`.
- Released beta.3 was then installed for all users (silently, over SSH). Opened 13:09:09, healthy 13:09:22: no setup page; the test agent's run, its model and the shared folder were there.
- My first silent install went to `D:\Program`, because I gave `/D=` with an unquoted path and the installer reads it up to the first space. Removed (data kept) and installed again with the path quoted.
- Evidence: `CM-8-1-uninstall-question-defaults-to-keep.png`, `CM-8-2-after-keep-and-reinstall.png`, `CM-8-3-keep-reinstall.log`.

## Faults found

| ID | Fault | Where | Status |
| --- | --- | --- | --- |
| FU-792-14 | "Restart now" does nothing on the first start | step 2 | fixed by 840 part 1; a real click on released beta.3 restarted the PC (step 7) |
| F1 | A typed Windows path (shared or not) is refused on Send with "Enter a full path, starting with a drive like C:\." Browse works. Evidence: `F1-typed-path.log`, `F1-typed-path-refused.png` | found during step 3 | sent to the Solution Designer |
| F2 | After reopening, and on the phone, a message with attached files shows the text built for the model (`**[Context]**`, `**[Message]**`, `/home/autobyteus/...` paths). Probably not only Windows; not checked on macOS or Linux. Evidence: `F2-history.log`, `F2-history-shows-built-message.png`, `CM-4-2` | steps 3 and 4 | sent to the Solution Designer |
| F3 | After Phone access is set up (mirrored networking), Computers is black for about 135 s after every start of Your AutoByteus (3 of 3 starts). The desktop session starts before the screen server is ready; its `xrdb` call then tries `127.0.0.1:6099`, and in this mode a closed port gives no answer instead of refusing, so it waits about 2 minutes. The same holds for anything inside Your AutoByteus that tries a closed `127.0.0.1` port (agents included). Evidence: `F3-desktop-black.log`, `F3-pc-black-screen.jpg` | step 3a repeat | sent to the Solution Designer; fixed in autobyteus-840 (checked on this PC with its build; not released yet) |
| 840-F4 | On Windows an automatic update opens the installer window and needs clicks and a permission prompt | step 5 | recorded by the Solution Designer in autobyteus-840; fixed there (checked on this PC with its build; not released yet) |

## Not tested

- "No" at the "Turn on WSL" permission prompt, then "Try again" (not done in step 2 or step 7).
- SmartScreen's warning for a browser download, and the installer running without administrator rights (see step 7).
- A PC that never had WSL or AutoByteus.
- FU-792-12's optional parts (Docker Desktop and Tailscale beside Your AutoByteus).

## How the PC was left

- Released 1.5.17-beta.3 installed for all users in `D:\Program Files\AutoByteus`, running.
- **Its Linux part carries the autobyteus-840 test build's layer** (the released app does not put the old one back). The next release installs its own.
- `.wslconfig` (mirrored networking) and the firewall rule `AutoByteus` from step 4 stay. The beta.3 installer is in his Downloads folder.
- His phone needs pairing again (step 6 removed the data). Test data made by API/E2E was removed.
