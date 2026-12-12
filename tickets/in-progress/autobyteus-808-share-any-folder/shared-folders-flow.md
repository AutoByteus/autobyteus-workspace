# The Shared folders and Computers flow, step by step (autobyteus-808)

- Owner: Solution Designer. Status: Draft. It waits for the Mac measurement (P-1) and then the founder's review, and only after that goes to the Product Team.
- Basis: requirements SR-003 and the founder's words (DEC-004, DEC-018); the code facts below.
- Purpose: one settled logical flow, so the UI is designed once, on facts.

## Words used everywhere

| Word | Meaning |
| --- | --- |
| **AutoByteus-Shared** | One folder in the user's home, `~/AutoByteus-Shared`. It exists once the Computer Engine is installed. Anything in it can reach computers, with no restart. |
| **Shared folders** | The list in the Computer Engine's card (Settings → Extensions): AutoByteus-Shared and the folders inside it, then the other folders the user added. |
| **Can read / Can read and change** | The access a folder gives computers. "Can read" is the default. |
| **Restart the Computer Engine** | Stop and start its virtual machine. Every running computer closes; their workspace files stay. |

## How the system behaves (facts the flow rests on)

| Fact | Source |
| --- | --- |
| The engine's virtual machine starts with the first computer and stops by itself when the last computer is removed | `computer-manager.ts` (the remove step: `if (left.length === 0) void this.deps.engine.stop()`) |
| A computer is removed when its agent destroys it, after 30 minutes without use, or when the node restarts. **The user cannot close a computer in the app today.** | `COMPUTER_LIMITS.idleMinutes = 30`; `computer-manager.ts` header; `ComputersPanel.vue` has no close action |
| The VM's folders are fixed while it runs, on both OS | Lima code (vz `attachFolderMounts` before start); QEMU 9p has no hot-add; Linux P-2b/P-2c |
| A computer's folders are fixed when it starts | Docker bind mounts |
| A core panel inside an extension's card already exists (Voice Input's microphone) | `ExtensionsManager.vue:44` |
| Extensions are managed in the desktop app only | Product Team's baseline |
| The desktop app can open a folder and show a folder picker | `electronApplication.ts:331-339, 366` |

## The flow

### 1. Installing the Computer Engine

1. The user installs the Computer Engine in Settings → Extensions (as today).
2. Once it is installed, the card shows **Shared folders**. From the first time the list is shown, or at the engine's first start, whichever comes first, core makes sure `~/AutoByteus-Shared` exists. If the folder is missing it creates it, empty; if it exists, its files are kept.
3. The list shows AutoByteus-Shared at the top with **Open**, and below it a short hint: put files here, or make a folder with New shared folder, then tell your agent "Use my folder …".

### 2. The everyday way: AutoByteus-Shared (no restart, ever)

1. **New shared folder** → the user types a name (for example "Invoices") → `~/AutoByteus-Shared/Invoices` is created and opened in Finder/Files → it appears in the list under AutoByteus-Shared, "Can read".
2. A folder the user makes inside AutoByteus-Shared with Finder/Files appears in the list too, the next time the list is shown.
3. Files dropped directly into AutoByteus-Shared are reachable as the whole folder.
4. The user can switch any of these folders to **Can read and change**. It applies to computers created from then on.
5. **It works at once, also while computers are running.** Running computers keep what they had.
6. Removing: folders inside AutoByteus-Shared are not removed from the list. To stop sharing one, the user moves it out of AutoByteus-Shared, or deletes it, in Finder/Files. The row's menu says so and offers **Open** for that.

### 3. Any other folder: Add a folder you already have (one restart)

1. **Add a folder you already have** → the system folder picker → the folder is checked:
   - a refused place (the home folder itself, `~/.ssh` and other credential folders, `~/Library`, the AutoByteus data, system places) → a message with the reason, and nothing is added;
   - more than 10 added folders → refused (people add one or two; the Mac engine starts with up to 18 shares, 22 fail).
2. The folder is listed with its own name (or a name the user gives when that one is used or invalid), "Can read".
3. **When it becomes usable:**
   - **No computer running** (the usual case when setting things up): usable at once. The engine is stopped, and its next start takes the folder.
   - **Computers running:** the row shows **"Waiting for the Computer Engine to restart"**, with two buttons:
     - **Restart now** asks first: "This closes 2 computers: (the agent and conversation of each). Pages open in them and their logins are lost; the files in their workspaces stay." **Restart** / **Cancel**.
     - **Later**: the folder becomes usable by itself after the last computer closes, which happens when the agents finish with them or after 30 minutes unused.
4. Changing its access ("Can read and change") or removing it from the list waits for a restart in the same way. A removal takes effect for agents at once: no new computer can get the folder. The engine forgets it at its next start.
5. "Can read and change" is allowed only in the home or on another disk. It is never allowed in a hidden folder, `~/Applications`, or a program or system folder, which are refused with the reason.

### 4. The agent

1. The user says "Use my folder Invoices". The agent creates a computer with `{name: "invoices"}`, and the computer has it at `/home/autobyteus/shared/invoices` with the folder's access.
2. A folder not in the list (by name or path) is refused, never shared silently. The agent is told to ask the user to add it, and asks in the conversation, for example: "I need the folder ~/Documents/Taxes. Please add it in Settings → Extensions → Computer Engine → Shared folders."
3. A listed folder still waiting for a restart gets an answer the agent can pass on: "the user added it; it is usable after the Computer Engine restarts (Restart now in the Computer Engine's settings, or when the running computers close)".
4. An agent never adds folders and never changes access.

### 7. Computers you manage (FR-6)

1. **The Computers list** is on the Computer Engine's page, beside Shared folders. It shows every computer of this node:
   - **yours (kept):** a name, its kind (Plain, or With AutoByteus inside), its folders, and Running or Stopped, with Open and Start or Stop;
   - **agents' (temporary):** which agent and conversation made it, with Open, **Keep** (it becomes yours) and **Close**.
2. **New computer:**
   - the user gives a name, chooses Plain or With AutoByteus inside, and ticks folders from the Shared folders list (each with its access);
   - it starts and opens;
   - at most 4 kept computers. With 4 computers already running, it is created stopped, and the user is told why.
3. **Kept means kept:**
   - it stops when unused for 30 minutes, when the engine restarts, or when AutoByteus quits, and comes back Stopped, with its logins, files and setup;
   - it starts again when the user opens it or an agent uses it;
   - quitting AutoByteus while kept computers run takes up to 15 s longer, so they stop safely.
4. **Changing its folders or name:** applied at its next start, keeping its logins and files.
5. **Delete** (asked first): the computer goes; its workspace folder on the Mac stays.
6. **Agents:**
   - "Use my computer Research": the agent lists the computers it may use, starts "Research" if it is stopped, and works in it;
   - agents in the user's own conversations may use kept computers. Applications' agents may not;
   - no agent deletes, renames or changes a kept computer.
7. **With AutoByteus inside:** after AutoByteus updates, the computer's next start runs the new version, with its data kept.
8. **Updates:**
   - the card shows "Update available" with the new version and what it changes, as extensions already do;
   - the user decides when;
   - updating keeps the engine and every kept computer (a new Lima: only the program is replaced; a new Docker: replaced inside and restarted; a new Ubuntu: only for new installs);
   - when a step cannot be done automatically, the card shows the steps;
   - **Remove** asks first and names the kept computers that go with it.
9. **The restart for a new folder** now closes only the agents' temporary computers. Kept computers stop and come back Stopped.

### 8. Other states

| State | What the user sees |
| --- | --- |
| A listed folder was deleted or moved on disk | "Missing" on its row; Remove works. The engine starts without it. |
| AutoByteus-Shared was deleted | It is made again, empty, at the next list view or engine start. |
| The app on another device, or in a web browser | No list, since extensions are managed in the desktop app. Agents still use the list kept on the node. |
| The Computer Engine is turned off or removed | No list; the list is kept on the node for when it comes back. |

### 9. What the engine's own page says ("How it works")

- Today it says: "It sees only the folders computers may share (/Users, /Volumes and /private, read-only) and the node's computers folder."
- Instead: "It sees only your AutoByteus-Shared folder, the folders you add to Shared folders, and each computer's own workspace. A computer sees only the folders an agent gave it, with the access you chose."

## Restart cost, in numbers

- Mac (P-1, P-1b): stop with 2 computers running 12.1 s; start 7.2–8.3 s. A "Restart now" is therefore about 20 s, plus starting the computers the agents create again.
- Linux (HDD): stop 14.6 s, start 20–22 s.

## Measured on the Mac (P-1, P-1b, 2026-12-12)

- Folders at `/host<path>`, including a path with a space, an `/opt` folder and a folder on another disk: all work.
- Live changes: every kind of change shows in a running computer within 0.6 s.
- Read-only: the VM's own root cannot write it, also after remounting.
- "Can read and change": works, and files belong to the user.
- A new folder inside the always-shared folder: usable by a new computer at once, with no restart, while another computer runs untouched.
- 100 MB read: 0.1 s.
- A removed folder: gone at the next start.
- A new folder: there at the next start.
- **An access change on the same mount point applies one start late** (as on Linux). So the engine gives a folder a new mount point when its access changes, and it applies at the next start.
- Up to 18 shares start; 22 do not (hence 10 added folders).
