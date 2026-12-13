# Product design brief: the Shared folders experience (autobyteus-808)

- From: Solution Designer, software engineering team (`solution_designer_203abb71c38646eba7fc166f1d02fb3c`), 2026-12-12
- Purpose: `New Request`
- Requirements: `requirements-doc.md` in this folder (UC-002…UC-005, REQ-007…REQ-011, AC-007…AC-011)
- Evidence: `investigation-notes.md` in this folder

## What the founder wants, in his words

- "we definitely need to support share any folder … otherwise, there is a huge limit, that's not acceptable."
- "most users … just want to create a folder, and then put the folder there for the computer engine."
- He wants a UI mock to approve before anything is built (Task "Done when": "the founder has approved … the UI mock").

## Background a designer needs

- **Computers.** An agent in AutoByteus can create a "computer": a Linux desktop with a browser, in its own container inside the Computer Engine's virtual machine on the user's Mac or Linux PC. The user watches and operates its screen in the Computers tab.
- **Shared folders.** A computer can read folders of the user's own machine, read-only, at `/home/autobyteus/shared/<name>`. Today only the agent can give it one, by typing an absolute path in its `create_computer` call. There is no UI at all for this.
- **The users.** Many are not technical: they should never need a path or a terminal.

## The experience to design

1. **A "Shared folders" list in the app.** Where it lives is the designer's call: the Computers tab, the Computer Engine's page under Extensions, or Settings. It must be easy to find for someone who wants to give a computer files. Include its empty state.
2. **"New shared folder"** (the main path):
   - the user types a name;
   - the app creates `~/AutoByteus Shared/<name>`, lists it and opens it in Finder (Mac) or Files (Linux), so the user can drop files in.
   - Name rules: 1–40 characters, letters of any language, digits, spaces and `-`. A name already in the list is refused. If the folder already exists on disk, it is listed as is and its files are kept.
3. **"Add a folder you already have"**: the user picks any folder with the system's folder picker.
   - A refused place is refused with its reason: the home folder itself, `~/.ssh` and other credential folders, `~/Library`, the AutoByteus data, system places such as `/System` or `/dev`.
   - The founder still has to decide whether this button is included (DEC-004/DEC-005 of the requirements); please show it so he can judge.
4. **Each listed folder** has:
   - **Open** (shows it in Finder/Files);
   - **Copy path**;
   - **Remove from list**, which keeps the folder and its files (say so in the confirmation);
   - a **missing** state, when the folder was deleted or moved on disk.
5. **How the user gives a folder to a computer.** The user says it to the agent: "use my folder Invoices". The agent passes the folder's name, and the computer sees it at `/home/autobyteus/shared/invoices`: lower-case, spaces as `-`. Show the user that sentence, or the name to say, so they know what to tell the agent.
6. **Read-only, and why.** The computer can read the folder but never change or delete its files. Results come back through the computer's workspace, as today. One short, calm line is enough; no security lecture.
7. **The app on another device.** When the app is not on the same computer as the node (another PC on a remote node, or the phone), **Open** cannot work. Decide what is shown instead.

## Constraints

- Mac and Linux behave the same. Windows (autobyteus-792, the same Product Team's other work) should be able to reuse this list later.
- No write access, no syncing, no per-computer folder picker (non-goals).
- Removing from the list never deletes files.
- Adding a folder never disturbs computers already running.

## Feasibility (do not design on unproven claims)

| Claim | Status |
| --- | --- |
| Create a folder in the home and open it in Finder/Files (Electron `shell.openPath`) | Proven: the app already opens files |
| System folder picker in the desktop app (`dialog.showOpenDialog`) | Proven: the app already uses it |
| Any folder (outside the old Mac places) can be shared | Measured on Linux (26 checks pass); the Mac is measured during design |
| Files added to a shared folder show up in a running computer within 5 s ("live") | **Not yet measured**: do not promise "instantly" in the UI; "the computer sees your files" is fine |

## What the design must answer

- Where the list lives and how a user finds it the first time they need it.
- The New shared folder flow, its errors and the moment after creation (Finder/Files opened).
- How the user learns what to say to the agent.
- The refused-folder message for "Add a folder you already have".
- The missing state, and Remove's confirmation.
- The other-device case.
