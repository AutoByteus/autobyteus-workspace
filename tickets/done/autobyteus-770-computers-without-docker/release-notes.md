## What's New

- **Computers no longer need Docker Desktop.** Agents' computers (the disposable Linux desktops with a browser that an agent creates with `create_computer`) now run in the **Computer Engine**, an extension you turn on in **Settings → Extensions**. One Install downloads everything a computer needs, with no other program to install, no administrator password and no restart. This version supports Apple silicon Macs.
- **The card tells you the cost before you install.** Computer Engine downloads about 1 GB when installed, then uses about 4 GB of disk; the images of the computers you use grow it, to 100 GB at most, and Remove frees it all. Each kind of computer downloads its image the first time it is used (1.1 GB, or 2.2 GB for a computer with AutoByteus).
- **The engine runs only while a computer needs it.** It starts with the first computer an agent creates and stops after the last one is removed and when the node stops. With no computer it uses no memory and no processor. The first computer after Install takes about two minutes (it pulls its image); later computers are ready in a few seconds, and the engine starts again from stopped in about ten seconds.
- **Computers behave as before.** Both kinds (plain, and with AutoByteus), the screen in Studio (View and Control), commands with their time limit, the workspace and shared folders (shared folders stay read-only), the limit of four, idle removal after 30 minutes, pairing and relay for a computer with AutoByteus, and the computers of applications all work the same. A computer sees only its own workspace folder and the folders shared with it, and the agent's browser and commands never run on your Mac itself.
- **A clear refusal when the engine is missing.** An agent that asks for a computer while Computer Engine is not installed, is off, is installing or failed is told what to do ("Computers need the Computer Engine: install it in Settings → Extensions."), and tells you. On a computer where the extension is not offered (an Intel Mac, Windows, a node that runs in Docker) the refusal says why.
- **Off, Update and Remove are safe at any moment.** Turning Computer Engine off, updating it or removing it removes the computers it runs (even while one is still starting or the engine is booting), stops the engine, and, for Remove, deletes the engine, its images and all its files. The computers' result folders stay. Applications that own a computer hear that it was removed because the engine was turned off, updated or removed.

## What you need to do

- **If you used computers with Docker Desktop (they were in beta): install Computer Engine.** Open **Settings → Extensions → Computer Engine** and press **Install** (about 1 GB). Computers no longer use Docker Desktop, even when it is running.
- **At the first start after this update**, the computers that ran in Docker Desktop are removed once: their records, their paired entries and their containers in Docker Desktop. Their result folders are kept, and Docker nodes and every other container in Docker Desktop are not touched. If Docker Desktop does not answer at that start, the node records a warning that names the containers to remove by hand in Docker Desktop (their names start with `autobyteus-cmp_`); it does not ask again, and the node never calls Docker Desktop afterwards.

## What is not changed

- Docker Desktop, its settings and its other containers. Docker nodes keep running on it.
- The tools, their results, the other refusal codes and the limits of computers.

## Not available yet

- Linux and Windows computers, and Intel Macs. The card says so with the reason on those machines.
- A button in the agent's conversation that installs the engine when a computer is refused: for now the agent's message says where to install it.

## Not checked automatically

- A first Install on a brand-new macOS account (macOS may ask you to confirm the downloaded program) was not tried on a clean account; the whole Install, start, stop, Update and Remove were run on a real engine in test accounts and in a packaged app.
- An account name longer than 34 characters is refused at Install with the reason (the engine's own limit on path lengths).

## For app developers

- The `reason` of `COMPUTER_REMOVED` gains `computer_engine_stopped` (the user turned off, updated or removed the Computer Engine). Handle it as any removal; deduplicate by `event.eventId` as before. The SDK contract lists it; the SDK is published in its own release.

## For the operator

- The Computer Engine package is released from `AutoByteus/autobyteus-extensions`, independently of the app, in the order that repository's README gives: the app that reads extension contract version 3 first, then the package (`computer-engine-v1.0.0`), then its catalog entry, each on the founder's word. An app with this change refuses computers with "the list of extensions does not offer the Computer Engine" until the catalog entry is published, so the package and the catalog follow the app release closely.

## Rollback

- This change includes a one-time cleanup of the computers that ran in Docker Desktop (above). Older AutoByteus versions need Docker Desktop for computers and cannot use the engine; the team did not run an older build against the cleaned data. If you need to go back, contact support instead of installing an older version.
