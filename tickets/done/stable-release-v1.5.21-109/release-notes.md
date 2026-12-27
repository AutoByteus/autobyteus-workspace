## What you need to do

- **Update the app, the phone app and every computer and node together.** A newer app can't load Agent Teams from an older node, an older app can't switch accounts or install an application from a file on an updated node, and messages with attached files do not go between an updated node and one that is not.
- **Docker: update your nodes to the new image.** Run `autobyteus-docker upgrade --all`; your home, data and Chromium volumes are kept. A node pinned to an older version needs `--tag latest`. The `latest-zh` image was not published for this version.
- **Do not install an older version over upgraded data.** Going back from this version is not supported. Contact support if you need to go back.
- **If your agents use computers:** open **Settings → Extensions** and update the **Computer Engine** to 2.0.0. Then tick **Computer Engine** under Extensions on each agent that uses computers. The computer tools now come from the Computer Engine, so until you do both, those agents have no computer tools. Your computers, their files and their logins stay.
- **Applications that use computers:** an application no longer starts if one of its agents or Teams still names a computer tool (`create_computer`, `list_computers`, `run_in_computer`, `stop_computer`, `destroy_computer`) in `toolNames`. AutoByteus says "tool 'create_computer' is not registered". If you rely on such an application, update it before you update AutoByteus.
- **If you use AutoByteus VPN:** after updating AutoByteus, update **AutoByteus VPN** to 1.1.1 under **Settings → Extensions**. Until then no new phone can be added over the VPN; phones you added before stay connected.
- **If you installed Desktop Control from a beta:** update AutoByteus first, then update Desktop Control under **Settings → Extensions** on each computer where you installed it, then the agent package that uses it.
- **If a phone you no longer trust was ever paired,** remove it and replace your saved keys.
- **Pairing over your local network:** update both computers. A computer on an earlier version no longer appears under "Found on your local network" on an updated one.
- **To use shared folders with a computer you control,** update both computers, then open **Nodes** once on the computer you control it from.
- **Docker nodes on a computer with Tailscale:** update the launcher by running the install command again.
  - macOS / Linux: `curl -fsSL https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.sh | bash -s -- install`
  - Windows PowerShell: `powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.ps1 | iex; autobyteus-docker install"`
  - A node that was left without a container starts again with `autobyteus-docker access-code --name <node>`.

## What's New

- **Send a message while an agent is working.** It goes to the agent and the work goes on. Claude, Grok 2, Codex and AutoByteus agents read it while a long shell command runs; that command moves to the background and keeps running.
- **Shared File System:** share one folder of a Mac or Linux computer with your other computers. It appears there at the same path, so agents on all of them work in the same files, which stay on the computer that shares them. Install it under **Settings → Extensions**.
- **AutoByteus VPN:** run your own VPN between your computers and phones, with no other server software and no account. Install it under **Settings → Extensions** on a Mac or Linux computer that stays on, and open one UDP port. Adding a phone takes one scan and then one tap.
- **Desktop Control** for GNOME 48 or newer on Wayland (x86_64): an agent can look at this computer's screen, click, type and press keys for you. You allow it, and you can stop it at any time.
- **Extensions bring their own tools and skills.** Tick an extension on an agent, and only that agent gets them.
- **Tools on Agent Teams:** tools you set on a Team are given to every member, on top of its own. Running members pick up a change without a restart.
- **Token usage per runtime and model,** with how it was paid: API key, subscription, local model or unknown. A Team or Org shows each member with what it delegated, and the total.
- **Agents continue after an account change.** After you switch a runtime's account or sign in again, agents that were working or had stopped at the usage limit continue by themselves. Agents you stopped stay stopped.
- **Applications can say which extensions they need,** and their page tells you when one is missing.

## Improvements

- After you install a newer version of an application, or edit an agent team, new and continued conversations work with the new instructions and members, without restarting AutoByteus.
- Installing over a running application now stops the application and its agents first. It starts again when you open it.
- The **Nodes** page shows one row per node, with a note only when something needs a look. You can take control of a paired node from its row.
- A node reachable over your private network and your local network is listed in both places; the row you click decides which one is used.
- **Install from file or folder** on the Applications page takes one absolute path on the node: an application folder or a `.tar.gz` file. To install a file from your computer on a node on another machine or in a container, copy it there first. On Windows, put it in the `AutoByteus-Shared` folder in your user folder and enter `/home/vncuser/AutoByteus-Shared/<file name>`.
- An application's **Configure** says which conversations its agent settings reach.
- Settings → Extensions says when an extension needs a desktop your computer does not have.
- On Antigravity, **Stop** ends the current turn and keeps the run open.

## Security

- A paired phone can now do only what its screens offer, and can no longer open AutoByteus's own files. It can still start agents, which work with your rights on that computer, so remove a lost phone right away.

## Fixes

- An application's tools keep working after an error in its run.
- An open application run no longer switches to **Offline** while it is working.
- An AutoByteus agent whose turn stops on an internal error shows a failed turn and answers your next message.
- A Team's token total no longer misses calls of its members.
- The Docker launcher no longer leaves a node without a container when Tailscale is switched off.
- A computer whose local address changed no longer stays listed at its old one, and pairings made with older versions can be removed.
- Stopping a run no longer cuts off a view that is open on it, and a long list of unavailable runtimes scrolls inside the model menu.
- Pressing Enter in a text field of the agent form no longer adds a whole group of tools.
- The message box in an application's chat no longer shows a scrollbar while its text fits, once the application is rebuilt with application SDK 0.6.1 or later.

## For application authors

- To give an application's agent the computer tools, remove their names from `toolNames` and add `"extensionIds": ["computer-engine"]` to its `agent-config.json`. That version of your application needs v1.5.21 or newer with Computer Engine 2.0.0; on an older AutoByteus its agents have no computer tools.
- New: `requiredExtensions` in `application.json`, and `applicationClient.requiredExtensions.list()`. An application that declares one needs v1.5.21 or newer.
- `RUN_FAILED` now means a real failure. A binding with status `FAILED` becomes `ATTACHED` again when the run works again, without an event.

## Good to know

- The Computer Engine update from 1.0.0 to 2.0.0 is checked on Linux x86_64.
- A continued conversation on Grok Build or Antigravity keeps the instructions it began with. New conversations use the new ones.
- Usage from before this version is kept unchanged. A run that had used several models shows it in one "Earlier usage" row, and who paid for earlier usage is shown as unknown, except for local models.
- Desktop Control: an agent sees everything on the screen you share, and the pictures go to its AI model provider.
- Shared File System: writing many small files on a connected Mac is slower, and when two computers save the same file at the same moment the last save wins. If the sharing computer loses power, the last second of saved work can be lost.
- AutoByteus on Windows can join an AutoByteus VPN but cannot run one yet. All traffic between your devices goes through the computer that runs the VPN, so it must be on.
