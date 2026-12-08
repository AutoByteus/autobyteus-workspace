# Use your Mac mini from your other computer, over your own WireGuard

You change nothing in WireGuard or on the router. WireGuard stays connected as usual.

## 1. Get AutoByteus 1.5.16-beta.1 on both computers

From https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16-beta.1 download:

| Computer | File |
| --- | --- |
| Mac with an Apple chip (Apple menu → About This Mac says "Apple M…") | `AutoByteus_personal_macos-arm64-1.5.16-beta.1.dmg` |
| Mac with an Intel processor | `AutoByteus_personal_macos-x64-1.5.16-beta.1.dmg` |
| Windows | `AutoByteus_personal_windows-1.5.16-beta.1.exe` (Windows will warn that the publisher is unknown) |
| Linux | `AutoByteus_personal_linux-x64-…AppImage` or `…linux-arm64-…AppImage` |

Already have AutoByteus? **Settings → Updates**, turn on **Receive beta updates**, press **Check for Updates**.
Once updated, do not go back to an older version.

## 2. On both computers

1. Connect WireGuard.
2. **Settings → Extensions**, under **Network providers**, find **Your VPN** and press **Install**.
3. Click **Nodes** on the left. On the **Manage Nodes** tab, under **Private network**, it says
   "Connected to a VPN at …". Press **Use this network**. It then says "On Your VPN · …".

## 3. On the Mac mini

On the same page press **Create access code**, then the **Create access code** button that appears, then **Copy**.
The code works once, within 30 minutes. Whoever has it controls that computer, so send it to yourself privately.

Leave the Mac mini awake, with AutoByteus open and WireGuard connected.

## 4. On your other computer

1. **Nodes**, then under **Controlled nodes** paste the code into **Access code (abps_…)**. The address fills in by itself.
2. Press **Add node**.
3. Press the small "open in its own window" icon next to it. That window is your Mac mini.
4. Optional: press **Pair** if agents on both computers should work together.

Optional, to find it without typing: turn on **Visible on my VPN** on the Mac mini. It then appears on the other
computer under **Found on your VPN**; press **Control**, paste the code, press **Add**.

## If something does not work

- "No VPN found on this computer": check WireGuard is connected. The address WireGuard gives the computer must
  start with 10., 192.168. or 172.16–31.
- It cannot be added although both say "On Your VPN": send me what each screen says.

## What has not been tried

- The official WireGuard app on macOS.
- Windows with all traffic sent through the VPN.
- Phones over a VPN.
- These steps were walked through with the released version on two Linux test computers on a real WireGuard
  network. On a Mac only the install was checked, not a connection.
- AutoByteus running in Docker cannot use Your VPN.
