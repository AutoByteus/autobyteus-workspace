## What you need to do

- **Update the desktop app and every node you connect to together.** An older app with a newer node (or the reverse) does not work.
  - A Docker node started from the desktop is asked to update about 2 minutes after the desktop starts. Otherwise run `autobyteus-docker update --all --version 1.5.15` on its computer.
  - A node still on an image older than 1.5.14 must be recreated once: `autobyteus-docker upgrade --all`.
  - Run `autobyteus-docker install` to update the launcher. `setup-code` is gone; use `autobyteus-docker access-code --name <node>`.
- **Do not go back to 1.5.14 or older after updating.** The first start converts stored data once (saved runs, application folders, node pairings), so going back is not supported. If you need to go back, contact support instead of installing an older version. If you use Applications, copy the `applications` folder of your data folder somewhere safe before you update.
- **Pair your paired nodes again, once.** Nodes → Manage Nodes shows **Pair again** on each. Until then, agents on the two nodes cannot work together.
- **Install Voice Input again if you used it.** The first start removes the old install. Open **Settings → Extensions** and press **Install** (about 2 GB), then choose your language and microphone again.
- **Setting up a node over your local network:** allow that network for the node first (Docker: `--allow-local-network`).
- **Phone:** on Android, install this release's APK. On iPhone and iPad, update the app when version 1.5.15 is offered to you.
- **Only if this applies to you:**
  - You installed an application from a GitHub link: that way of installing is gone. Install it again from a file or a folder and set it up again.
  - You pointed a server's database, logs or memory elsewhere with `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR` or `AUTOBYTEUS_MEMORY_DIR`: these are no longer read. Move your files into the data folder first.
  - You build your own applications: their pages now run in a sandbox, without `localStorage`, `sessionStorage`, IndexedDB or cookies. Keep state in the application's backend.

## What's New

- **Running agents and teams stay running through a restart** or an update, with their conversations.
- **Applications:** install from AutoByteus's signed list, a file or a folder; give them settings and secrets; use them beside AutoByteus or in full screen. They keep running when you leave and show their agents' activity. Apps built with Application SDK 0.1.2 can open web links, asking you first.
- **Extensions (Settings → Extensions):** optional capabilities you install per node. Voice Input and Tailscale are there.
- **Private network:** your nodes find each other and pair in one click, and one access code adds a node.
- **Usage limits:** with **Settings → Model Routing** on, a run whose runtime reaches its limit continues on another one.
- **Phone:** videos and audio open in the phone's own player and start at once.
- **Pictures:** agents, teams and orgs can bring their own picture, and you can set yours (**Settings → Profile**).
- **Attach files of any size** to a message or a Project Task.
- **Sandboxes:** an agent can run an agent package in a disposable node (on a Mac with Docker Desktop).
- A node can be set to send its model calls through a paired node, so it needs no API key of its own.

## Improvements

- A conversation shows the same rows in the same order live, after a reload and on the phone, and one response stays one block.
- A message you send while an agent is working waits under the conversation until the agent takes it.
- A delegated task reads "New task" instead of "You".
- Files open with word wrap and without line numbers, with more file types highlighted.
- A cleaner Memory page and a more compact Nodes page.
- A clear message when an agent's runtime is not signed in.
- The runs an application starts stay out of your run list and Workspaces. To see them, turn on **Show application runs** (Settings → Server Settings → Basics → Applications).

## Fixes

- A new Organization started from its own view keeps a working message box.
- A Codex agent no longer stays refused in a workspace until the server restarts.
- Messages to a Claude agent that woke itself no longer fail.
- An Antigravity run whose saved conversation is gone continues in a fresh session.
- Agents keep their MCP tools after a restart, and editing MCP servers keeps your other settings in `mcps.json`.
- A Team's live view recovers by itself after a lost connection.
- Creating a Docker node on Windows works again.
- Phone Setup over the same Wi-Fi works the first time.

## Good to know

- The update from 1.5.14 was tested on a Mac and on a Docker node with made-up data, not on a Windows or Linux desktop.
- An application's settings can show an empty **Runtime** field. The saved runtime is kept and used.
- On a phone, the Files screen can show "Folder contents could not be loaded" for a folder tapped right after the screen opens.
- Voice Input on a Mac with Apple Silicon needs `ffmpeg` (for example from Homebrew).
