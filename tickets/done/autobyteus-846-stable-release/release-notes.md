## What you need to do

- **Back up first.** Update the desktop app and all your nodes to 1.5.17 together. **On Windows, read the next section before updating:** the new local node starts empty.
- **Lead Radar and Proofline:** on each updated node, open **Applications → Installed** on your computer as the owner. Choose **Update** for Lead Radar 1.2.2 and Proofline 0.3.1. If you're already using Lead Radar 1.2.0 and Proofline 0.3.0, they still open before you update. Updating in place keeps your data, settings and saved keys; removing an application clears its keys. If you installed from a file or folder, use **Reinstall** with the newer package or folder.
- **Docker nodes:** a node on the 1.5.16 image can take the server update without replacing the image. Keep the existing volumes. To get the new image as well, run `autobyteus-docker upgrade --all --tag latest` on the Docker host. If a node asks for a newer image, use that command.
- **Phone:** reconnect to your updated node to load the new pages. If the node was on Windows, set up phone access again and pair with the new node.

## Before updating Windows from 1.5.16

- You need **Windows 11 on an Intel or AMD PC**, with virtualization enabled. Windows 10 and Arm PCs cannot run this version.
- AutoByteus now sets up its own Linux using Windows Subsystem for Linux (WSL). **It does not import your earlier local agents, runs, installed applications, settings or keys.** The old data stays in your Windows user folder under `.autobyteus`. If you need that history in the app, stay on 1.5.16 for now. This does not reset separate remote nodes.
- On first start, choose a drive. Allow about 11 GB free for setup, including a download of about 3 GB, plus 10 GB left over if you choose C:. If WSL is off, approve the Windows prompt and restart when asked. After setup, add your keys, sign in to your runtimes and install your applications again. Use **Phone Setup** to turn on mirrored networking for access from another device.
- Share files through `AutoByteus-Shared` in your user folder, or add folders in **Settings → Extensions → Computer Engine → Shared folders**. Your other Linux distributions and Docker Desktop stay separate.
- With mirrored networking, checking a local service that isn't running can take about two minutes to fail. We couldn't recheck that delay on the newest WSL.

## What's new

- Docker nodes can now manage Codex, Claude Code, Antigravity, Grok and DeepSeek Harness. The new image includes all five. On an older image, a missing runtime may first show **Not installed**. The next check installs it if automatic runtime updates are on, as they are by default. Allow space for downloads and sign in separately on each node.
- In **Settings → Agent Runtimes**, you can go back to a previous version. The node checks that an update starts before switching to it.
- Updated applications have more room for their content. Lead Radar's chat button shows a spinner while the agent works and a dot for an unread reply.
- If two nodes cannot pair, the error now explains what happened at each address tried.

## Fixes and limits

- Fixed a problem resuming Anthropic conversations with thinking enabled after local media changed.
- **Mac and Linux:** you can use the desktop app and connect to existing nodes. There is no Computer Engine to install from the extension catalog, including on Apple silicon and Linux x64. This release does not enable local computer creation or bring back Docker Desktop sandboxes. The Windows Linux setup is not a Computer Engine either.
- **Application developers:** SDK 0.4.2 needs AutoByteus 1.5.17 or newer on the stable channel. The Windows app no longer includes a standalone server for the development kit. Use a Mac or Linux installation or your own server build.
- The release check for starting Codex runs was skipped because the test account had reached its usage limit.
