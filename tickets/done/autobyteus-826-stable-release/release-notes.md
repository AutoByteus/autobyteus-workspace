## What you need to do

- **If you rely on Mac sandboxes, wait before upgrading.** This version removes the Docker Desktop sandbox tools. The replacement Computer Engine is not in the extension catalog. Neither Apple silicon nor Intel Macs can install it today. The engine is designed for Apple silicon only. Windows and Linux could not host the old sandboxes either.
- **Save your work first.** Copy anything you need out of a running sandbox before you quit. Its container and temporary volumes are disposable. The update removes leftover sandbox containers and pairings. Files already saved to result folders stay on your Mac, under `computers` instead of `sandboxes`. Your own shared folders are not deleted. Remove the old sandbox tools from each agent’s tool list and the old skill from its instructions. The update does not rewrite these settings. Do not rely on computer tools until you have a working engine.
- **Update the desktop app and every node together.** Back up first. On each Docker host run `autobyteus-docker upgrade --all --tag latest` to get the new stable image. An in-place server update alone is not enough. After the first start, do not install an older version over converted data. Contact support if you need to go back.
- **Update your installed applications without removing them.** Older applications appear grey until updated. On your computer open **Applications → Installed** as the node owner. Choose **Update** for Lead Radar 1.2.0 or Proofline 0.3.0. This keeps your data, settings and saved keys. Removing the application clears saved keys. For a file or folder install, choose **Reinstall** with a compatible package or updated folder. If no compatible version is available, check with the publisher before upgrading.
- **On your phone**, reconnect to the updated node to see Applications. The node supplies the new page. You do not need a new phone app for this feature. Manage installs and updates on your computer.

## What's New

- When a turn fails, choose **Continue** or **Switch model**. You can adjust options such as Thinking before you continue. Open Settings follows manual and automatic switches on both desktop and phone. If a switch affects a draft, use **Refresh** before reselecting your old model.
- Agents can choose a model and settings when delegating local work. The conversation shows which model each agent started with and who chose it.
- **Applications** brings installed and available apps together. You can configure their agents and teams like other runs and open your applications from a paired phone.
- **Your VPN** lets nodes find each other on a private network you already use. Choose it in **Settings → Extensions → Network providers**.

## Improvements

- Attach files of any type to a conversation. Native agents can take in new messages during long turns.
- Application developers: rebuild for frontend contract 7 with the current SDK and devkit. A failed turn ends with `ERROR`; do not wait for a later `TURN_COMPLETED`.

## Fixes

- Fixed a Windows startup problem that could stop the server before the app opened. If 1.5.15 will not open, download the Windows installer and install it over the existing version.
- Application chat shows completed turns even when the panel connected late.
