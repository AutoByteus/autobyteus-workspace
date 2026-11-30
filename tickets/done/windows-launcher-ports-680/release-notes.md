## The Windows launcher can create nodes again

(For the release that includes this change. The fix is already live: the launcher is served from the `personal` branch, not from a release.)

- **`autobyteus-docker new-container` works on Windows.** It failed with "You cannot call a method on a null-valued expression" when it chose host ports, so a Windows owner could not create a node with the launcher (`new-container`, `reset` and a recreate with fresh ports all failed; `upgrade --all` of a node that keeps its saved ports was not affected). It now creates the node, picks unique ports, and prints the setup code, in Windows PowerShell 5.1 and in PowerShell 7.
- **To get it on a computer where the launcher is already installed, run the install command again** (`powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.ps1 | iex; autobyteus-docker install"`). The launcher is a local copy, and the install command downloads the fixed scripts over it.
