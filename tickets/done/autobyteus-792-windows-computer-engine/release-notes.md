# AutoByteus for Windows now runs in its own Linux

## What you need to do

On Windows only. macOS and Linux need nothing.

- This version needs Windows 11 on a PC with an Intel or AMD processor, with virtualization turned on. Windows 10 and
  Arm PCs can't run it: on such a PC, switch updates to the stable channel before this version installs.
- Keep about 10 GB free on one drive. The first start downloads about 2.4 GB and sets up AutoByteus. If WSL is off,
  Windows asks for your permission and restarts your PC once.
- AutoByteus starts empty. Agents, runs, settings and keys from the earlier Windows app are not moved; they stay in
  `%USERPROFILE%\.autobyteus`. Add your keys, sign in to your agent runtimes again, and pair your phone again.
- To reach it from your phone or another computer, turn on WSL's mirrored networking once. Phone Setup shows the steps.
- If you build apps with the developer kit: the Windows app no longer carries the server engine the kit used. Use
  AutoByteus on macOS or Linux, or a server folder you built.

## What's new

- On Windows 11, AutoByteus runs in its own Linux (WSL), which the app sets up and updates. It is separate from your
  own Linux distributions and from Docker Desktop, and leaves them as they are.
- Your agents see only the Windows folders you share: the `AutoByteus-Shared` folder in your user folder, and folders
  you add under Settings → Extensions → Computer Engine → Shared folders.
- Uninstalling asks whether to keep or remove your AutoByteus and its data.
- The Windows installer is about half its earlier size.

## Known gap in this beta

- Starting Codex agent runs was not checked before this beta: the test account had reached its usage limit.

## Not yet on Windows

- The Computer Engine, which runs computers for you and your agents, is not available on Windows yet.
