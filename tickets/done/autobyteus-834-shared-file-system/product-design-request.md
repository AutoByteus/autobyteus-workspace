# Product Design Request — autobyteus-834: the Shared File System extension

- **Purpose:** New Request, from the Solution Designer of the Software Engineering Team (Project Task autobyteus-834). The founder asked for the experience to be shown before anything is built: "I don't know how the user experience will be … you'll create the ticket …". The Task says: "screens with the Product Team, as for Private Network".

## The founder's words (2026-12-14, voice; read for meaning)

> "…another Mac … has a really big disc … buy some hard disk … plug [it] onto a Linux machine and then we can even use that machine as a shared storage … after user installed this shared extension on different nodes and they can make that node … a storage server … they can specify which folder they want … configure it in extension UI … when they start as a server … the other node … take advantage of the disk provided by the other…"

Later the same day, about the design:
- "we can build the UI in the extension itself … more like just other extensions we have" — the UI lives in the **extension's own page** (Settings → Extensions → Shared File System), like Voice Input, Tailscale and Your VPN.
- "need administrator password that's fine because user want to use it" — one administrator step per computer at setup is acceptable.

## Decided (the founder with the Solution Designer)

- **How it works:** AutoByteus serves the chosen folder itself. Other computers connect to it through AutoByteus's own secure node-to-node connection (at home, over the user's VPN, or over Tailscale). Nothing is opened to the internet.
- **Who:** only the user's **own** nodes in this first version (not teammates').
- **Computers:**
  - storage: a Mac or a Linux computer running AutoByteus directly (not a Docker node);
  - using a share: Macs and Linux;
  - no Windows.
- **Same path everywhere:** a share appears at `/Volumes/autobyteus-shared/<share name>` on every computer, so agents' paths mean the same files everywhere. This takes **one administrator step per computer** the first time; the password goes into the operating system's own prompt, never into AutoByteus. Afterwards, connecting, reconnecting and restarting need no password.

## What the tests proved (temporary GitHub Mac and Linux machines; investigation notes, evidence 01–03)

- **Proven:**
  - a shared folder served by AutoByteus, attached as an ordinary folder;
  - reading, writing, folders, 1000 small files, a 50 MB file;
  - git (commits, lock files, permissions);
  - a lost storage computer gives an error within 1–6 seconds, never a freeze.
- **Not yet proven (don't design them as certain):**
  - the traffic going through AutoByteus's node-to-node link (being tested now);
  - automatic reconnection when the storage comes back;
  - the speed across the internet: many small files will be slow when the storage is far away.

## Journeys to show

1. **Make a storage computer:** install Shared File System → choose a folder → give the share a name → Share.
   - The page shows: sharing, the folder, the free space on its disk, which of your nodes are connected.
   - It refuses a disk root, a system folder, or a credentials folder (for example `~/.ssh`) with a short reason.
   - On a Docker node: not available, with a reason.
2. **Use it from another computer:**
   - install Shared File System → "Shares on your nodes" lists each share (name, which node, free space, reachable or not) → Connect;
   - the first time on this computer: the one administrator step, explained plainly, done in the system's own prompt;
   - then "Connected at `/Volumes/autobyteus-shared/<name>`", with a way to open it or use it as an agent's workspace.
3. **Everyday:** the storage computer is off or unreachable → "not reachable"; agents working there get errors, and the work doesn't freeze. It comes back by itself.
4. **Stop:** Stop sharing (storage), Disconnect (other computer), Remove the extension. Files stay on the storage disk.
5. **Say plainly:**
   - two computers saving the same file at the same moment: the last save wins;
   - far away: slower for many small files.

## Constraints

- **The UI lives in the extension's page** (the founder). If the Nodes page or the workspace picker needs a small hint, propose it, but the extension page is the main place.
- One folder per share; never a whole disk, credentials or keys.
- No public exposure.
- Plain wording for a non-technical person; English and Chinese, as the app.

## Open questions this design should help the founder decide

- Can one computer have several shares, or just one, in this first version? (Recommendation: one, to start simple.)
- Should a client connect automatically to every share of its own nodes, or only when the user clicks Connect? (Recommendation: Connect per share.)
- How visible should "free space" be, and should a share warn when the disk is nearly full?

## References (read-only)

- `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/requirements-doc.md` (UC-001…007, DEC-834-01…05)
- `…/investigation-notes.md` (the probes and their results)
- the other extensions' pages, as the pattern: Tailscale and Your VPN (`private-network-own-vpn`, design `own-vpn-736`)
