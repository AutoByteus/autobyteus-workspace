# The Shared folders and Computers flow, step by step (autobyteus-808)

- Owner: Solution Designer. Status: **Approved** 2026-12-12 with the requirements (SR-016) and the mock at `design/shared-folders-808` `0ef290c6`, under the founder's delegation.
- Basis: requirements SR-008 and the founder's words (FR-1…FR-6, DEC-004, DEC-018, DEC-019, DEC-022); the code facts and measurements below.
- Purpose: one settled logical flow, so the UI is designed once, on facts.

## Words used everywhere

| Word | Meaning |
| --- | --- |
| **AutoByteus-Shared** | One folder in the user's home, `~/AutoByteus-Shared`. It exists once the Computer Engine is installed. Anything in it can reach computers, with no restart. |
| **Shared folders** | The list in the Computer Engine's card (Settings → Extensions): AutoByteus-Shared (one row; the folders inside it are not listed), then the other folders the user added. |
| **Read / Read, write** | The access a listed folder gives computers. "Read" is the default. Everything inside the folder has the same access (the founder: "the parent folder and all the subfolders are inherited"). |
| **Restart the Computer Engine** | Stop and start its virtual machine. Every running computer closes; their workspace files stay. |

## How the system behaves (facts the flow rests on)

| Fact | Source |
| --- | --- |
| The engine's virtual machine starts with the first computer and stops by itself when the last computer is removed | `computer-manager.ts` (the remove step: `if (left.length === 0) void this.deps.engine.stop()`) |
| A computer is removed when its agent destroys it, after 30 minutes without use, or when the node restarts. **The user cannot close a computer in the app today.** | `COMPUTER_LIMITS.idleMinutes = 30`; `computer-manager.ts` header; `ComputersPanel.vue` has no close action |
| The VM's folders are fixed while it runs, on both OS | Lima code (vz `attachFolderMounts` before start); QEMU 9p has no hot-add; Linux P-2b/P-2c |
| A computer's folders are fixed when it starts | Docker bind mounts |
| A computer you keep keeps its logins, browser settings and files through a sudden quit, an engine restart, a change of its folders and an engine update; the browser is back in under 2 s | Mac P-2 |
| A core panel inside an extension's card already exists (Voice Input's microphone) | `ExtensionsManager.vue:44` |
| Extensions are managed in the desktop app only | Product Team's baseline |
| The desktop app can open a folder and show a folder picker | `electronApplication.ts:331-339, 366` |

## The flow

### 1. Installing the Computer Engine

1. The user installs the Computer Engine in Settings → Extensions (as today).
2. Once it is installed, the card shows **Shared folders**. From the first time the list is shown, or at the engine's first start, whichever comes first, core makes sure `~/AutoByteus-Shared` exists. If the folder is missing it creates it, empty; if it exists, its files are kept.
3. The list shows AutoByteus-Shared at the top with **Open**, and below it a short hint: put files or folders here, then tell your agent "Use my folder …".

### 2. The everyday way: AutoByteus-Shared (no restart, ever)

1. **Open** on AutoByteus-Shared → Finder/Files; the user makes folders or puts files in it. There is no "New shared folder" button (the founder: "What's the difference?"; DEC-028).
2. A folder the user makes inside AutoByteus-Shared with Finder/Files, at any depth, is usable at once: the agent names it ("Use my folder Invoices"; core looks on the disk when asked) or gives its path. Nothing inside AutoByteus-Shared is listed; **Open** shows it in Finder/Files.
3. Files dropped directly into AutoByteus-Shared are reachable as the whole folder.
4. AutoByteus-Shared has one access, "Read" by default, switchable to **Read, write**. Everything inside it has that access. A change applies to computers created from then on.
5. **It works at once, also while computers are running.** Running computers keep what they had.
6. To stop sharing something inside AutoByteus-Shared, the user moves it out, or deletes it, in Finder/Files. AutoByteus-Shared's ⋯ says so.

### 3. Any other folder: Add folder (one restart)

1. **Add folder** → the system folder picker (its New Folder button makes a new one anywhere) → the folder is checked:
   - a refused place (the home folder itself, `~/.ssh` and other credential folders, `~/Library`, the AutoByteus data, system places) → a message with the reason, and nothing is added;
   - more than 10 added folders → refused (people add one or two; the Mac engine starts with up to 18 shares, 22 fail).
2. The folder is listed with its own name (or a name the user gives when that one is used or invalid), "Read".
3. **When it becomes usable:**
   - **No computer running** (the usual case when setting things up): usable at once. The engine is stopped, and its next start takes the folder.
   - **Computers running:** the row shows **"Waiting for the Computer Engine to restart"**, with two buttons:
     - **Restart now** asks first: "This closes 2 agents' computers: (the agent and conversation of each). Pages open in them and their logins are lost; the files in their workspaces stay. Your kept computers stop and keep everything." **Restart** / **Cancel**. (About 20 s.)
     - **Later**: the folder becomes usable by itself once no computer runs: when the agents finish with theirs, after 30 minutes unused, or when the user stops or closes them in the Computers list.
4. Changing its access ("Read, write") or removing it from the list waits for a restart in the same way. A removal takes effect for agents at once: no new computer can get the folder. The engine forgets it at its next start.
5. "Read, write" is allowed only in the home or on another disk. It is never allowed in a hidden folder, `~/Applications`, or a program or system folder, which are refused with the reason.

### 4. The agent

1. The user says "Use my folder Invoices". The agent creates a computer with `{name: "invoices"}`, and the computer has it at `/home/autobyteus/shared/invoices` with the folder's access.
2. A folder not in the list (by name or path) is refused, never shared silently. The agent is told to ask the user to add it, and asks in the conversation, for example: "I need the folder ~/Documents/Taxes. Please add it in Settings → Extensions → Computer Engine → Shared folders."
3. A listed folder still waiting for a restart gets an answer the agent can pass on: "the user added it; it is usable after the Computer Engine restarts (Restart now in the Computer Engine's settings, or when the running computers close)".
4. An agent never adds folders and never changes access.

### 5. Computers you manage (FR-6)

1. **The Computers list** is on the Computer Engine's page, beside Shared folders. It shows every computer of this node:
   - one list, no group headings (the founder: "why there's something like yours, what is that?"). A **kept** computer shows its name, its kind (Plain, or With AutoByteus), its folders, and Running or Stopped, with **Open**, **Start** or **Stop**, and a menu with **Edit** and **Delete**;
   - an **agent's temporary** computer shows its agent's name ("Research Assistant's computer") with a small **Temporary** tag, its conversation, with **Open** (look in, or step in, for example to log in for the agent) and **Close** (asked first). No Keep: a computer that stays is made with New computer.
   - With no computer yet: a short line on what a computer is, and **New computer**.
2. **New computer:**
   - the user gives a name and chooses the kind:
     - **Plain**: a Linux desktop with a browser, for agents to browse and work in;
     - **With AutoByteus**: a separate AutoByteus with its own agents and data, in its own computer.
   - The default kind is **Plain** on Mac and Linux, where AutoByteus already runs on the computer itself.
   - The user ticks folders from the Shared folders list (each with its access).
   - It starts and opens. The first computer of a kind downloads once, with progress (times measured on this Mac's connection; they vary):
     - **Plain**: the desktop, about 1.2 GB, about 2 minutes;
     - **With AutoByteus**: about 2.3 GB, about 4 minutes, when nothing is downloaded yet; about 1.1 GB, about 2 minutes, when a Plain computer already downloaded the desktop (the AutoByteus image is built on the same desktop, so they share it);
     - after an AutoByteus update, a computer with AutoByteus inside downloads the new release at its next start (up to about 1.1 GB), with the same progress.
     - Later computers of a kind start in seconds.
   - At most 4 kept computers. With 4 computers already running, it is created stopped, and the user is told why.
3. **Open** takes the user to the conversation view's right-side **Computers** tab, with that computer selected; no overlay. An agent's computer opens in its conversation; a kept one in the conversation the user last had open, or New chat when there is none. Open on a computer that is starting goes there too and shows Starting…. The Computers tab shows one list, no headings: the user's kept computers and this conversation's agents' computers (with their Temporary tag). With no conversation open, it shows the kept computers. A stopped kept computer is shown at the same size as a running one, its screen area black ("off") with **Stopped** and a **Start** button in the middle; Start turns it on in place (the founder: "if it's a stopped … just use a black … show it as a stop"). (The founder: "in the right side of tabs, we already have computers. Why can't we show it there?"; DEC-027.)
4. **Kept means kept:**
   - it stops when unused for 30 minutes, when the engine restarts, or when AutoByteus quits (no extra wait when quitting), and comes back **Stopped**, with its logins, browser settings and files;
   - it starts again when the user presses Start or Open, or when an agent uses it (in about a second; the browser is ready in under 2 s).
5. **Edit (folders or name):**
   - a new name applies at once;
   - new folders or a changed access apply at its next start. If it is running, the dialog offers **Restart it now** or **At its next start**;
   - the confirm line says what stays and what doesn't: "Its files, logins and browser settings stay. Programs you installed into its system are reset." (The computer is rebuilt from its image with its home kept; measured.)
   - the same applies when the user changes a folder's access in the Shared folders list, or removes it from the list: the access menu and the Remove dialog name the kept computers that use it and say what resets at their next start (DEC-038, SR-018).
6. **Delete** (asked first, naming what goes: its logins, browser settings and programs): the computer goes; its workspace folder on the Mac stays. Delete works also while the Computer Engine is off; what it leaves inside the engine is cleared at the engine's next start (SR-018).
7. **Agents:**
   - "Use my computer Research": the agent lists the computers it may use, starts "Research" if it is stopped, and works in it;
   - agents in the user's own conversations may use kept computers. Applications' agents may not;
   - no agent deletes, renames or changes a kept computer.
8. **With AutoByteus:** paired and controlled. An agent's temporary computer is **paired** only (as today: agents on this node hand work to it; the access credential is used during creation, in memory, and dropped). A computer **you** make With AutoByteus is paired **and** this app keeps its access, both automatically at creation (no code to type): it is listed in Settings → Nodes as controlled by this app, and its ⋯ has **Open its AutoByteus**: its AutoByteus opens in its own window, as the Nodes page's Open does for any controlled node today (`openNodeWindow`); a stopped computer starts first. Its row on the Nodes page shows Stopped while it is stopped, and its Open there starts it first. It starts with no agents of its own. Windows' Your AutoByteus is the same, the app connected to it. After AutoByteus updates, the computer's next start runs the new version, with its data, agents and logins kept (the way AutoByteus's Docker nodes are upgraded today).
9. **Updates of the Computer Engine:**
   - the card shows "Update available" with the new version and what it changes, as extensions already do;
   - the user decides when, with **Update**; it asks first: "Running computers stop; agents' temporary computers close. Your kept computers stay." It takes under a minute (measured: about 12 s to stop, under 1 s to replace the programs, 8 s to start, 3 s to update Docker inside);
   - updating keeps the engine and every kept computer;
   - when a step cannot be done automatically, the card shows the steps;
   - **Remove** asks first and names the kept computers that go with it.
10. **The restart for a new folder** closes only the agents' temporary computers. Kept computers stop and come back Stopped.
11. **Windows (Task autobyteus-792 DEC-004, the founder's decision; designed now, built after this ticket):**
    - AutoByteus cannot run on Windows itself. At the app's first start, the app installs and configures the Computer Engine by itself (on Windows it is not optional), and the engine creates the user's computer With AutoByteus; the app connects to it ("Setting up your AutoByteus…", with progress).
    - If Windows needs a permission or one restart to turn on its built-in Linux, the first-start screen says so plainly and continues after it.
    - In Settings → Extensions → Computer Engine, that computer is in the Computers list as **Your AutoByteus**: Open shows its screen; no Delete, and no Stop while the app uses it (it holds the user's agents and data); it updates with the app.
    - More computers, of either kind, come from the same New computer.
    - Your AutoByteus runs inside the engine, so it is always a running computer: an added folder or access change always waits for a restart. **Restart now** and an engine **Update** restart Your AutoByteus too; their dialogs add "Your AutoByteus restarts too; this window reconnects by itself (about a minute)." **Later** applies "the next time Your AutoByteus starts" (the app or the PC restarting), not "once no computer is running".
    - Please design this first start and the "Your AutoByteus" row with the rest, so nothing is designed twice.

### 6. Other states

| State | What the user sees |
| --- | --- |
| A listed folder was deleted or moved on disk | "Missing" on its row; Remove works. The engine starts without it. |
| AutoByteus-Shared was deleted | It is made again, empty, at the next list view or engine start. |
| The app on another device, or in a web browser | No list, since extensions are managed in the desktop app. Agents still use the list kept on the node. |
| The Computer Engine is turned off or removed | No list; the list is kept on the node for when it comes back. |

### 7. What the engine's own page says ("How it works")

- The extension's catalog description says it runs computers for the user and his agents (today: "Runs agents' computers…"); its sizes as measured (part 5.2).
- Its status line: "Running", or "Stopped: starts when a computer starts" (today's "starts when an agent creates a computer" is wrong once the user starts kept computers).
- The page reports its height to AutoByteus like the other extensions' pages (contract §5 `{resize}`); today it never does, so "Loading…" stays drawn over it and the frame stays 120 px high (a bug at `autobyteus-extensions@ac4ed3d` `computer-engine/ui/index.html`, fixed in this ticket since it edits this page).

- Today it says: "It sees only the folders computers may share (/Users, /Volumes and /private, read-only) and the node's computers folder."
- Instead: "It sees only your AutoByteus-Shared folder, the folders you add to Shared folders, and each computer's own workspace. A computer sees only the folders it was given, with the access you chose."

## Restart cost, in numbers

- Mac (P-1, P-1b): stop with 2 computers running 12.1 s; start 7.2–8.3 s. A "Restart now" is therefore about 20 s, plus starting the computers the agents create again.
- Linux (HDD): stop 14.6 s, start 20–22 s.

## Measured on the Mac (P-1, P-1b, P-2, 2026-12-12)

- Folders at `/host<path>`, including a path with a space, an `/opt` folder and a folder on another disk: all work.
- Live changes: every kind of change shows in a running computer within 0.6 s.
- Read-only: the VM's own root cannot write it, also after remounting.
- "Read, write": works, and files belong to the user.
- A new folder inside the always-shared folder: usable by a new computer at once, with no restart, while another computer runs untouched.
- 100 MB read: 0.1 s.
- A removed folder: gone at the next start.
- A new folder: there at the next start.
- **An access change on the same mount point applies one start late** (as on Linux). So the engine gives a folder a new mount point when its access changes, and it applies at the next start.
- Up to 18 shares start; 22 do not (hence 10 added folders).
- Computers you keep (P-2): a sudden quit right after writing a file kept the file; after the engine started again, the computer started in 0.2 s and the browser was back in 1.8 s with its profile.
- Changing a kept computer's folders (a rebuild, home kept): the browser starts with the same profile in 1.8 s; programs installed into its system are gone.
- An engine update in place (Lima 2.3.0 → 2.3.1, Docker 29.10.1 → 29.10.2): the virtual machine, the kept computers and the desktop download kept; everything back in seconds.
- The desktop takes 4.7 GB inside the engine, once, shared by every computer; each kept computer adds only what it stores.
