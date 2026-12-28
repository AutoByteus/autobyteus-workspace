# File shares and shared workspaces

One computer (Mac or Linux) shares one chosen folder. The owner's other nodes use it at the same path,
`/Volumes/autobyteus-files/<name>`, so agents on all of them work in the same files (autobyteus-834). Sharing,
connecting, mounting and the file server are the **Shared File System** extension's work (role `shared-file-system`,
[extensions.md](./extensions.md#shared-file-system-shared-file-system)); this page is what the node does with the result.
Core never mounts anything, and it does not detect mounts or storage devices: it knows a share only from what the
extension says.

## What the node knows

`src/file-shares/` (`FileShares`; it imports only `node:` modules), given once per host by
`compositions/file-shares-composition.ts`, before the node listens.

- **The list** (`KnownShares`, `<app data>/file-shares/known-shares.json`, mode 0600): the extension's `shares` answer
  without the states: each share's storage computer (`null` for this one), name, shared path and, for the own share, its
  real folder; and the folder for skill links. It changes when the extension calls `ctx.sharesChanged()` and is emptied
  when the extension is removed. Off, Update and a fault do not change it: the folder is still a share, and other
  computers come back to it.
- **Which share a path is in** is read from that list only, never from the extension and never from the folder.
- **Whether a share can be used now** asks the extension (2 s). `ok` (own) and `connected` mean usable; every other
  state, and an extension that is off, being updated or does not answer, has one sentence
  (`share-unavailable-text.ts`). An extension that is not installed means there is no share.
- **GraphQL** `fileShares { computer name path state }` (the owner and his phones) feeds the chat's workspace menu, which
  lists them in a **Shared File System** group (`ChatSharedFolderOptions.vue`). Choosing one selects its path as the
  workspace. It is empty when the extension is not installed, is off or does not answer. The query is on the phone list
  because the phone build bundles the chat's menu; no phone screen shows the group (the phone's own folder list shows a
  share that is already a workspace).

## A run in a share

- **Start.** `WorkspaceManager` asks before it touches the workspace's folder. A share that is coming (`connecting`,
  `starting`, an extension update) is waited for, at most 10 s; otherwise the start is refused with the sentence, which
  the chat shows (REQ-011: with the storage computer offline, "“<name>” on <computer> can’t be reached. Check that it is
  on and connected, then try again."). The folder is compared as given, without resolving links, so a lost mount is
  never touched.
- **After a restart** (`restart-resume/runs-back-after-restart.ts`, [Restart Resume](./restart_resume.md)): runs that
  work in no share come back at once; the others wait until every share they work in is usable.
- **Terminals** are not checked at their start.

## Files between own nodes

A file that lies in a share goes to another of the owner's nodes **by reference** (`{sharedFolder, path, name}`), not as
a copy, when that node is one of the owner's own, the share is usable here and that node says it can use the file
([Reference files between nodes](./remote_collaboration.md#reference-files-between-nodes)). Every other node gets copies
and is not asked. `FileShares.localPath` is the one owner of the check that a named path stays inside the share.

## Configured skills

Claude, Codex and Grok expose configured skills the same way on every workspace: the shared
`WorkspaceSkillMaterializer` links each skill into `<workspace>/.claude/skills`, `.codex/skills` or `.grok/skills`. It
reuses an existing link to the same skill, repairs broken links and removes the links it holds when the run ends. Codex
first checks `skills/list`. A configured-skill run refuses a different workspace-owned entry with the same name;
`ALL_INSTALLED` prefers it. Run preparation does not need the run's memory folder. AGY keeps its private capsule. See
[Skills](./skills.md) (Codex and Claude; Workspace collision policy).

In a workspace of a share every computer sees the same entry, so the entry points to
`<mounts>/.skills/<hash of its shared path>` (the extension's skill links folder), and each computer has there its own
link to its own copy of the skill (`backends/shared/shared-workspace-skill-entry.ts`). While the folder is shared the
entry is never removed; a run that ends removes only this computer's link, when no other run holds it. When sharing
begins or ends, the entries held by running agents are replaced in one step, so a running agent finds its skill at every
moment.

Folders left under `<memory>/runtime-skill-profiles/` by v1.5.6-beta.2 and beta.3 runs are inert and may be deleted.

## Ordinary folders and external storage

AutoByteus uses ordinary directory paths and filesystem APIs for every workspace. Workspace registration is metadata
only; selecting a registered workspace keeps its resolution errors rather than silently substituting a temporary folder.
The Docker launcher can use any operator-supplied directory through `AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR`:
`<root>/shared` maps to the shared folder and `<root>/nodes/<name>` to that node's workspace. The launcher keeps private
settings, sign-ins and memory volumes and installs no storage. A Docker node cannot share a folder or connect one.

AutoByteus does not inject `safe.directory` into Git environments. Explicit operator Git configuration and provider
authentication remain independent. Outside a share, a filesystem outage can stall ordinary operations: the bounded waits
of a share do not apply to other network folders.

## Known limits

- A save is on the shared disk within a second. If the storage computer loses power, or the disk is pulled out without
  ejecting it, saves of the last second can be lost. Before you pull out the disk, stop sharing and eject it.
- A program gets the current text when it opens a file. When two computers change the same file at the same time, the
  last save wins, as with two programs on one computer. The list of a folder can show another computer's change up to
  about 3 seconds late.
- Letter case follows the shared disk. On a Mac's usual disk `Readme.txt` and `README.txt` are one file, also when a
  Linux computer makes them: the second save replaces the first.
- The app's file list does not show another computer's change by itself.
- macOS makes `._` files on the shared folder.
- SQLite's WAL mode is not available in a share.
- A disk that is shared cannot be ejected until sharing stops.
- A folder on a network drive cannot be shared; share a folder on a disk of the computer itself.
- On a Mac whose user answered "Don't Allow" when macOS asked about network volumes, a connected folder cannot be used
  until it is allowed under System Settings → Privacy & Security → Files & Folders → AutoByteus; it then goes on by
  itself. The connection can still be ended. The unmount can take about 5 s, or about 15 s when another program on the
  Mac does not answer macOS's disk service.
- A connection that has ended can leave its folder under `/Volumes/autobyteus-files`, empty and locked: Turn off, Remove
  and quit only unmount it, and on a refused Mac macOS may also keep Disconnect from removing it. Nothing can be saved
  in it; a later connection of that name uses it again.
- A Files panel that was opened while macOS refused access shows the folder only after the window is reloaded.
- A program inside the folder when AutoByteus crashes can wait up to a minute on Linux.
- Locks between computers only by lock files.
- A run that was working on a connected computer while the extension there was turned off, updated or disconnected keeps
  the old, dead folder: stop it and write to it again. Update shows no warning.
- A terminal opened before the folder is there must be opened again.
