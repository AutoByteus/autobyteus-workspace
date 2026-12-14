# Product Design Brief — autobyteus-792: AutoByteus for normal Windows users, running inside its own Linux

- From: Solution Designer, software engineering team, Task autobyteus-792 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), 2026-12-12
- Purpose: `New Request` (`Product Design Requested`)
- Requirements state: `Draft`. The founder's direction is decided (DEC-001, DEC-002 below). Use cases and acceptance criteria are not written yet; this design is meant to help the founder see and decide the experience.

## The founder's request, in his words (2026-12-12)

- On the UI: "can you please ask the product team to work on the UI. I really want to understand if we should simulate that UI. I also want to have a look how it works based on your design, because how does the user use it, or how does the user experience it when they are using it."
- On the users (DEC-001): "a lot of Windows user they don't understand anything so it's just the normal user right … whatever user who is running the trying to install it".
- On what is built (DEC-002): "they need to run our application inside … the computer itself … because our runtime doesn't work on Windows … a lot of them don't know how to use a wsl … why not run our application inside … the computer uses Linux … and pair with or just have access control to it so that user can open a separate window … some users don't even know how to install docker".

## What the user should experience (the Solution Designer's current proposal; to be shaped by the design)

The user is a normal Windows user. Everything works with clicks; nothing to type; no word like WSL, Linux, Docker or terminal is needed to understand it.

1. They install AutoByteus on Windows like any app and open it.
2. The app recognizes it is on Windows and offers one action, for example "Set up AutoByteus", with what it will do and its cost: a download of about 1–3 GB and several GB of disk.
3. If Windows' built-in Linux support (WSL2) is off: one "Yes" on Windows' own permission prompt, then a restart of the PC. The app explains this in plain words and continues after the restart without the user hunting for anything.
4. The app downloads and starts its own Linux with AutoByteus inside, with progress.
5. The app connects to it by itself (no access code to copy) and the user works in the normal AutoByteus window. Everything actually runs inside that Linux.
6. Later openings: the app starts that AutoByteus again and connects (it keeps running and keeps the user's data, like a normal installation; it is not a temporary computer).
7. The user chooses which Windows folders (projects, documents) AutoByteus may use.
8. Agents' own computers (browser and so on) also run in that Linux, as on the Mac.

## States and situations the design should cover (from the investigation so far)

- First run: not set up → setting up (download and start progress) → ready.
- Windows' Linux support is off → the one permission prompt and restart → resume after the restart.
- The PC cannot do it, with the reason in plain words and what to do:
  - virtualization switched off in the PC's firmware (BIOS);
  - Windows too old;
  - not enough disk or memory;
  - an organization's PC where the user is not allowed to approve the prompt.
- Download or start failed: reason and retry; nothing half-installed left.
- Starting on later openings (a short wait while it starts), and AutoByteus not answering.
- Choosing and changing the shared Windows folders.
- Removing it (frees the disk; the user's data: keep or delete is a decision to show).
- Updates of AutoByteus inside it (likely automatic with the app; to confirm).

## Not yet proven (do not design visible promises on these as facts)

- Whether the app can turn on WSL2 with one permission prompt plus a restart, without the user typing a command, on Windows 10 and 11 for normal users. A real Windows test is planned.
- Whether the app can connect to AutoByteus inside WSL2 by itself without an access code. Today's computers pair without a code on the Mac; on Windows it is unproven.
- Sizes and times (download, disk, start time): estimates only. The Mac Computer Engine downloads about 1 GB, uses about 4 GB, and starts its VM in about 7 s.
- Folder sharing speed from Windows into the Linux: slower than local; how much is unmeasured.

## Context

- The Mac version of the Computer Engine (autobyteus-770) is merged, not released: an extension, installed from Settings → Extensions, with a card showing the download size before Install. On Windows the founder wants this to be a first-run flow for normal users rather than something found in Settings; how it is presented is the design's to decide.
- The current Windows app starts again since autobyteus-790's fix (not released).
- Requirements and investigation: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine/tickets/in-progress/autobyteus-792-windows-computer-engine/requirements-doc.md` and `investigation-notes.md` (draft).

## What the design should answer for the founder

How a normal Windows user goes from installing AutoByteus to working in it, and on every later opening, including the one-time Windows step and the failure cases, so that the founder can see and judge the experience before anything is built.

## Constraints

- No build of the product feature before the founder approves requirements and design.
- No release.
