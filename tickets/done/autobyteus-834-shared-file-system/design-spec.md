# Design Spec — autobyteus-834: the Shared File System extension

## Solution And Approval Basis

- **Current solution revision ID:** SR-015 (ending a connection that macOS refuses, DEC-834-27). SR-014 (one limit named, DEC-834-26; no technical change). SR-013 (unmounting when macOS refuses; network drives refused). SR-012 (the release belongs to the ticket). SR-011 (one measured price corrected, DEC-834-23; no technical change). SR-010 (a Mac asks again about each file, after AR-014. SR-009: limits accepted after CRR-005. SR-008: the rule for creates, after CRR-002; SR-007 one file's place, after ARCH-REV-004; SR-006 one correction after ARCH-REV-003; SR-005 after ARCH-REV-002; it also holds the founder's request REQ-011).
- **Approved requirements baseline:** `requirements-doc.md` at SR-001, with DEC-834-19 added in SR-002, SR-005, SR-009 to SR-015. Approval: see its Document Status.
- **Behavior-defining supplement:** the Product Team's `ui-ux-spec.md` @ `0c0a91d7` (DEC-834-08). Called "the screens" here.
- **User approval of the design:** **Approved by the founder (Ryan) on 2026-12-23**, in the Solution Designer's conversation, for the design at SR-003. SR-004 changes no behavior he approved; he is told what changed. SR-005 adds his own request of the same day (DEC-834-20). It was his answer to the summary that ended "do you approve this design?" and said that a yes leads to the review and then the build. His words: "I trust your, to be honest, as long as you propose reasonable solutions, I trust it because you did tons of investigation. … as long as you follow common sense … Provide a good user experience … I think you can propose very good solutions." Not covered by it: anything on his own machines, and any release or catalog change; each needs his separate yes.
- **Design status:** SR-010 passed the review (ARCH-REV-008); its two corrections of words are taken. SR-007 passed (ARCH-REV-005). SR-008 changes the rule for creates and adds one field to the opening of a stream; passed (ARCH-REV-006), with its suggestion S-1 taken.
- **Investigation notes:** `investigation-notes.md` (facts `C-…`, prototype results `P-…`, unproven `N-…`).
- **Authorities read:** `references/design-principles.md`; the project's `DESIGN.md`; the extensions repository's `DESIGN.md`; `autobyteus-server-ts/docs/modules/extensions.md`; `docs/design/node_access_model.md` (NA rules, NAS table); `docs/design-cases.md` (all on 2026-12-22).
- **Project conflicts with the general principles:** none.

Paths: `S:` = `autobyteus-server-ts/src/`, `T:` = `autobyteus-ts/src/`, `W:` = `autobyteus-web/`, `E:` = the extensions repository, `F:` = the file server repository (today `autobyteus-nfs`).

## Current-State Read

- An extension's server part runs in the node. It gets a context per role, answers actions, and is stopped within 5 s at Off, Update, Remove and quit (C-1, C-4, C-6). It cannot reach another node.
- Nodes talk through `/rest/remote/*`. The route to a peer, the signature and the check at the other side have one owner each (C-7). On a plain network the traffic is HTTP; only the request itself is signed (C-8).
- Files travel between nodes as copies with a delegation or message (C-11, C-12).
- The node's own process uses a workspace with calls that block its main thread: it starts agents, terminals and commands in it, and its file tools and the file view look at paths (`claude-sdk-client.ts:102`, `claude-sdk-process-owner.ts:86`, `codex-app-server-client.ts:101`, `T:tools/file/workspace-path-utils.ts:22,27`, `T:tools/terminal/execution-cwd.ts:16,21,35`, `api/rest/workspaces.ts:45`). So nothing that answers such a call may run in that thread.
- A workspace is a folder path, kept as given (C-13). Skills are links in it to a folder of this computer (C-14).
- The page bridge knows calls, height, language and links (C-15). The card shows one English line.
- The NFS project is a separate tool with its own setup, services and guide in the app (C-16). Its folder and disk identity code and its signing fit here.

The structure is healthy. What is missing: a way for an extension to talk to itself on the owner's other nodes, and one place where core asks "is this path in a shared folder?".

## Task Size And Architectural Risk (Mandatory)

- **Task size:** Large. Four codebases; about 60 files in AutoByteus; a new network file server; a new extension.
- **Architectural risk:** High. A new node-to-node channel, an administrator step, an extension contract that is frozen once published, and the user's files pass through new code.
- **Escalation trigger:** N-4, N-5 or N-1 fails; a contract field changes after the first extension release; the 38 s run of P-11 comes back.

## Architecture Investigation Evidence

| Source | Observation | Design Decision Supported |
| --- | --- | --- |
| Evidence 10 A, 12 | An encrypted stream over a WebSocket works, direct and through a relay | D-1 |
| Evidence 13 | With the stream in a child process of the node, blocking calls take milliseconds, also when two nodes use each other's folder at once; with it in the node they took 62 to 125 s (ARCH-REV-001) | D-8 |
| Evidence 10 B, 11 A | One-time token; root-owned helper | D-5, D-6 |
| Evidence 10 C–G, 11 D–H | The library fails, our server passes; the mount options; pause and error times; window of 16 MB | D-3, D-4 |
| Evidence 09 | On a Mac each share is mounted one level below the shared location; the locked empty folder | D-6 |
| C-1 to C-18 | Where each change attaches | Target mapping |

## Intended Change

AutoByteus lets the same extension on two of the owner's nodes ask each other and open an encrypted stream. The node decides who may open one; a child process of the node, the carrier, moves the bytes between the stream and a local socket the extension names. So file calls are answered even while the node's main thread waits for one. The extension uses this to carry file traffic between a small file server on the storage computer and a private local port on the connecting computer, which the operating system mounts as a folder. Core learns the shares through a role action, for the workspace menu, files by reference and skills.

```text
storage computer                                     connecting computer
 node + extension part ─── signed request, answer ─── node + extension part          (who may, which share; no file bytes)
 folder ← file server ← carrier ═══ stream ═══ carrier → door (127.0.0.1) ← OS mount /Volumes/autobyteus-files/<name>
          (F program)  (child of the node) (encrypted) (child)  (F program)           ← agents, chat, terminal, the node itself
```

## Change Scope (Mandatory)

- **In scope:** UC-001 to UC-009.
  - AutoByteus server: extension contract version 5; the extension channel between own nodes; file shares; files by reference; skill links in shared workspaces.
  - AutoByteus web: page bridge, card, dialogs, workspace menu; the NFS Guide removed.
  - Extensions repository: the new `shared-file-system` package.
  - NFS project: becomes `autobyteus-file-server`.
  - Documents named under Target Mapping.
- **Derived consumers of changed structures:** the files of a message or work packet (`TransferredFile` → `SentFile`): every reader is listed in the mapping (group B). `ExtensionItem`: GraphQL type, web type, card.
- **Deliberately left alone:** pairing and credentials; `ReceivedFiles`' store and sweep; the other extensions; the Docker launcher's shared folder variable; the file explorer's change watching.
- **Follow-ups:** FU-834-01 (agents' computers use a share), FU-834-02 (checks that block the node), FU-834-03 (a missing ordinary folder), in `follow-ups.md`.

## Terminology

New glossary entries: **file share** (one folder a node offers to the owner's other nodes; not the "Shared folders list" of computers), **storage computer** (the computer a file share's files are on), **shared location** (`/Volumes/autobyteus-files`), **carrier** (the node's child process that moves the bytes of extension streams), **door** (the private local port through which the operating system reaches a connected file share), **extension channel** (how an extension reaches itself on another own node).

## Design Decisions In Short

| ID | Decision | Instead of |
| --- | --- | --- |
| D-1 | Core gives the extension a channel to itself on own nodes: `ask` (one JSON question) and `open` (one encrypted stream). Core does not know what is said | File traffic known to core; the extension opening its own port |
| D-2 | One extension, both roles; state read from reality where it can be (is it mounted, is the helper there), records only for what the user decided | A record of "set up" that can be wrong |
| D-3 | One Go program with a share side and a door side, standard library only | The `go-nfs` library (lost text); a JavaScript door |
| D-4 | A file is answered when the server has it, and flushed within a second | A flush per file (9 times slower) |
| D-5 | Linux: a root-owned helper allowed by one sudo rule | A setuid program; an `/etc/fstab` line, which fixes port and token |
| D-6 | The shared location is locked; the script unlocks it only while it changes it | A folder in which a program could write files that are nowhere |
| D-8 | The stream runs in a child process of the node on both computers (the carrier); the extension gets no stream, it names a Unix socket to join | The stream in the node's main thread: a blocking call in the share then waits for itself. A worker thread: it cannot be given an accepted connection. The Go program carrying it: it would need the relay, WebSocket and encryption a second time, for every extension |
| D-7 | Core itself keeps which folders are shares (`KnownShares`: names and paths, no state), told by the extension whenever that changes. Only whether a share is usable now is asked, at every use | Asking the extension for both: then no agent with a skill starts in any folder while the extension is updated or broken (AR-009), and nothing is known at a restart (AR-010). A state in the copy: it would be old |
| D-9 | An agent starts in a share only when the folder is there. A start by a person or an agent waits up to 10 s, then is refused with a sentence. Agents brought back after a restart wait for their share as long as it takes | Starting in the empty folder: that agent never sees the files. Dropping them: he would have to start each again |

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | New | — | Page → bridge → `share` action → check → (step) → program `share` → link → record | DS-001 |
| UC-002 | New | — | Page → `connect` action → (step) → door → stream → mount → record | DS-002, DS-011 |
| UC-003 | New | Menu → workspace path → run | The same, with a group from `fileShares`; file calls through DS-003 | DS-003 (also for the node's own calls), DS-004 |
| UC-004 | New | — | Liveness, hold, errors, relink; disk watch | DS-005, DS-006, DS-011 |
| UC-005 | New | — | Actions `stopSharing`, `disconnect`; `stop(ctx)` | DS-007 |
| UC-006 | New | Extensions start after the node listens | `start(ctx)`: clean up, link, mount again | DS-008 |
| UC-007 | New | `OutgoingFiles.send` → status → upload → message → `ReceivedFiles` | The same, with files in a share asked first and sent by reference, between own nodes only; a teammate's node gets copies as today | DS-009 |
| UC-008 | New | `WorkspaceSkillMaterializer` → link in the workspace | The link in `.skills`, the workspace's entry points to it; links of running agents move when sharing begins or ends | DS-010, DS-012 |
| UC-009 | Removed | Nodes → NFS Guide | — | — |
| UC-010, 011 | Passing through | C-11, C-12; C-1 to C-6 | Same as current | — |

## Relevant Supplemental Task Artifacts

| Artifact | Relationship | Status |
| --- | --- | --- |
| The screens @ `0c0a91d7` | Texts, states, actions, focus | Approved |
| `probes/channel/`, `probes/linux-helper/` | Show that the shapes work. The product code is written new from this design | Evidence |

## Task Design Health Assessment (Mandatory)

- **Change posture:** Feature, with one retirement.
- **Current design issue found:** No in the owners touched. Four files are near or over 500 lines (C-17).
- **Structural triggers:**
  - *A second consumer of a rule:* installed, on, not busy is needed for calls from the page and from another node → one owner, `ExtensionCalls`, taken out of the manager.
  - *A growing file:* `peer-gateway.ts` gets one handler; its request parsers move to `peer-request-parsers.ts` first. `peer-client.ts` gets nothing; the new client is its own file, as `peer-relay-client.ts` is.
  - *A variant in a mechanism:* shared workspaces differ from others only in where the link is and one extra entry → one new file used by the materializer, not a second materializer.
- **Deliberate deviations:** the extension's server part is one long file (repository convention: one module, sections by owner).
- **Root cause classification:** No Design Issue Found.
- **Refactor needed now:** Yes, the two extractions above, and the NFS project.
- **Deferrals:** none.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- **Contract location:** this section. The extension contract's part moves into `autobyteus-server-ts/docs/modules/extensions.md` with the change.
- **Shown to the user:** in the Solution Designer's conversation, 2026-12-22 and 2026-12-23, with the request to approve the design.

### 1. The extension contract, version 5

A description with `provides: "shared-file-system"` needs `contractVersion` 5. Platforms: `darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`. Not available in a container. All additions are optional fields.

| Where | Field | Meaning | Read by |
| --- | --- | --- | --- |
| Context, this role only | `ownNodes.list()` → `[{ nodeId, name }]` | The owner's paired nodes, without agents' computers | Part |
| | `ownNodes.ask(nodeId, input)` → `{ ok: true, output }` or `{ ok: false, reason }` | One question to this extension there; at most 5 s; at most 64 KB each way | Part |
| | `ownNodes.open(nodeId, input, to)` → `{ ok: true, output, connection }` or `{ ok: false, reason, output? }` | An encrypted two-way stream to this extension there, joined to a local socket. `to` = `{ socketPath, firstLine? }`: a Unix socket the part's own program listens on, and a line written to it first. Answered within 15 s | Part |
| | `sharesChanged()` → `Promise<void>` | A share was added or removed, own or connected; also called once in every `start(ctx)`, before the own share takes connections. Core calls this part's `shares` directly (so also during Update), keeps names and paths, and moves the skill links of running agents. The part awaits it. It never rejects | Part |
| | `shortDir` | As for `computer-engine`: a folder with a short path, for the program's sockets | Part |
| Part's export | `fromOwnNode.ask(ctx, from, input)` → output | Answers such a question; `from` is `{ nodeId, name }` | Core |
| | `fromOwnNode.open(ctx, from, input)` → `{ output, to, joined?(connection) }` or `{ refused: output }` | Accepts a stream and names the socket it joins, or refuses it. `joined` is called when the bytes flow | Core |
| `status()` | `messageTranslations?` `{ "<locale>": text }` | The card's line in other languages | Card |
| | `turnOffWarning?` `{ text, translations? }` | What stops when it is turned off; none when nothing does. `{node}` stands for the node's name | Turn off dialog |

`connection` is `{ ended: Promise<string>, end() }`, the same on both sides. The part never sees the bytes. Either side's program closing its socket, `end()`, Off, Unpair and the node's end each end the stream on both computers; there is no half-closed stream. `ended` resolves once, with a word for the log; it never rejects.

`reason`: `notOwnNode` (not paired, or not own), `unreachable`, `notInstalled`, `off`, `refused` (the other part said no; its answer is `output`), `failed` (anything else; the log has the detail). A part that is being updated answers as `unreachable`.

**Before `start(ctx)` is done** a part can already be called (the node listens first). Every call may therefore be the first one: the part reads its records at the first use, whichever call that is, and only then answers. It never says "no share" while its record exists.

Role actions core calls:

| Action | Answer | Used for |
| --- | --- | --- |
| `shares` `{}` | `{ skillLinksDir, shares: [{ from: { nodeId, name } or null, name, path, folder or null, state }] }` | Menu, files by reference, skills |

`from: null` is this computer's own share; `folder` is its real folder (null for a connected one). `state`: see part 4. Answered from memory after the records are read. `ok` and `connected` mean that the path can be opened now. `skillLinksDir` is always there. Core fills `from: null` with its own node ID (`FileShares`).

### 2. The page bridge

| Message | Meaning |
| --- | --- |
| AutoByteus → page `{ locale, ownComputer, nodeName }` | `ownComputer`: this window is the computer's own desktop window. `nodeName`: the name of the window's node |
| page → AutoByteus `{ id, pickFolder: true }` → `{ id, ok: true, output: { path } }` | The system's folder window; `path` null when closed. Refused unless `ownComputer` |
| page → AutoByteus `{ statusChanged: true }` | The card reads the list now |
| AutoByteus → page `{ id, ok: false, error, code }` | `code` as the node gave it (`EXTENSION_OFF`) |

### 3. Between nodes

Two routes, signed like every peer request. Both sides check: the peer is `own`, and is not an agents' computer.

| Route | Request | Answer |
| --- | --- | --- |
| `POST /rest/remote/extension-messages` | `{ fromNodeId, toNodeId, extensionId, input }` | `{ accepted: true, nodeId, output }` or `{ accepted: false, nodeId, code, message }` |
| `GET /rest/remote/extension-streams` (WebSocket) with query `fromNodeId, toNodeId, extensionId, certificate` | `certificate`: SHA-256 of the opener's certificate, as `certificateFingerprint` writes it (base64url, 43 characters), inside the signed path | first text frame `{ accepted: true, nodeId, certificate, signature }`. A refusal is an ordinary HTTP answer (403) with the JSON as above, before any upgrade |

After `accepted`, binary frames carry TLS 1.3, with both certificates checked against the two fingerprints. `signature` is the accepting node's key over `extension-stream-accepted \n <the request's signature> \n <certificate>`. Inside TLS the opener writes one line of JSON (`input`), the accepter one line (`{ "ok": true, "output" }` or `{ "ok": false, "output" }`, then it ends), and after that the bytes are the extension's. Order of a stream's opening:

1. Opener's node: is the peer own; signs the request with its carrier's fingerprint in the path; gives its carrier the address, the headers and the peer's public key.
2. Accepter's node: the gate and `PeerGateway.admit`, own node, extension on. It signs `accepted` and hands the raw connection to its carrier, before the upgrade is answered.
3. The two carriers do the upgrade, TLS and both fingerprint checks. The accepter's carrier reads the opening line and passes `input` to its node; the part decides; the carrier writes the answer.
4. Each carrier joins the stream to its socket. From here no byte needs either node's main thread.

A carrier makes its certificate when it starts, in memory. The certificate's key never leaves it, and the node's signing key never enters it. A connection that arrives by the node's own TLS port cannot be handed over and is refused; peers never come that way (a peer's `https` address is a gateway's, which reaches the node by plain HTTP).

Codes: `EXTENSION_NOT_INSTALLED`, `EXTENSION_OFF`, `EXTENSION_BUSY`, `NOT_AN_OWN_NODE`, and the gateway's existing ones.

Files by reference:

| Message | Field | Meaning |
| --- | --- | --- |
| `received-files/status`, request | `sharedFiles: [{ sharedFolder: { nodeId, name }, path, size }]` | "Can you use these files where they are?" `nodeId`: the storage computer; `path` relative, with `/` |
| the same, answer | `sharedFiles: [boolean]` | In the same order |
| Message and work packet | `files: [ { sha256, size, name } or { sharedFolder, path, name } ]` | A copy already there, or a file in a share |

**Only between own nodes.** The sender names a shared file only to a node that `isOwnUserNode` allows; every other node gets copies, as today, and is not asked. The receiver checks the same: a request or message with a shared file from any other node is refused (`NOT_AN_OWN_NODE`) and nothing is delivered.

**`path` stays in the share.** `FileShares.localPath` is the one owner: it refuses an empty or absolute path, a `..` part, a backslash and a NUL; then it resolves all links and requires the result to be a regular file inside the share's own resolved folder. Refused in a question: `false`. Refused in a message: the existing answer for a file that is not there (`REFERENCE_FILE_CHECK_FAILED`), nothing is delivered.

### 4. What the extension says and stores

| Record / Message | Fields | Written by → read by |
| --- | --- | --- |
| Ask `{ kind: "share" }` → `{ share: null }` or `{ share: { name, state, disk, freeBytes, sizeBytes } }` | `state`: `starting`, `ok`, `diskAway`, `notAllowed`, `folderGone`. `disk`: the disk's name. Sizes null when unknown. `share: null` only when there is no `share.json` | Storage part → connecting part |
| Open `{ kind: "files", name, uid, gid, token, system }` → `{}`; `system`: `darwin` or `linux`, anything else is refused as a wrong input, like a bad token; refused `{ code }`: `noShare` (no `share.json`, or another name), or the share's state when it is not `ok` | The account that uses the folder there, the door's token, and which file client calls (its creates need it) | Connecting part → storage part → program |
| `ctx.dir/share.json` (0600) | `name`, `folder`, `volume` (the disk's lasting identity), `secret` (signs file handles) | Part; part and program |
| `ctx.dir/connections.json` | list of `{ nodeId, nodeName, name, ended }` | Part |

`secret` is kept so that open files on other computers stay valid when the program restarts. A share's identity is `nodeId` + `name`.

States of a connected share, the same words in `state`, `shares` and GraphQL: `connecting`, `connected`, `unreachable`, `off`, `diskAway`, `notAllowedThere`, `notAllowedHere`, `ended`. Of the own share: `starting`, `ok`, `diskAway`, `notAllowed`, `folderGone`.

What the connecting side makes of the storage side's answer:

| Answer | State here | Record | Goes on by itself |
| --- | --- | --- | --- |
| Open: `noShare`; `reason` `notInstalled` or `notOwnNode` | `ended` | `ended: true`, unmounted | No. If a share with that name appears again, it is offered with Connect |
| `starting` | `connecting` | — | Yes |
| `diskAway`, `notAllowed` | `diskAway`, `notAllowedThere` | — | Yes |
| `folderGone` | `ended`: "No longer shared", with Dismiss (DEC-834-19) | stays, not ended | Yes, when the folder is back. After Dismiss there is no record; then Connect |
| `reason` `off` | `off` | — | Yes |
| `unreachable`, `failed` | `unreachable` | — | Yes |

**What core stores:** `<app data>/file-shares/known-shares.json`, written by `KnownShares` only: `{ "skillLinksDir": "…", "shares": [{ "from": { "nodeId", "name" } or null, "name", "path", "folder" or null }] }`, the `shares` answer without `state`. It changes with `sharesChanged` and is emptied when the extension is removed. Off, Update and a fault do not change it: the folder is still a share, and other computers come back to it. A missing or unreadable file means none is known; the next `start(ctx)` writes it.

### 5. The page's actions

| Action | Input → answer |
| --- | --- |
| `state` | → `{ platform, step, busy, disks, share, shareFailure, others }` |
| `checkFolder` | `{ folder }` → `{ exists }` or `{ refused: { folder } }` |
| `share` | `{ name, folder }` → `{}` or `{ refused: { name?, folder? } }` |
| `connect` | `{ nodeId, name }` → `{}`; what is wrong is in `others[].failure`, already set when this answers |
| `stopSharing`, `retryStep`, `cancelStep` | `{}` → `{}` |
| `disconnect`, `dismiss` | `{ nodeId, name }` → `{}` |

- `step`: null or `{ for: "share" | { nodeId, name }, state: "waiting" | "closed", command }`; `command` only on Linux, else null.
- `busy`: null or `{ doing: "share" | "stop" | "connect" | "disconnect", nodeId, name }`.
- `disks`: external disks `{ name, path, freeBytes, sizeBytes }`.
- `share`: null or `{ name, folder, path, disk, mount, freeBytes, sizeBytes, state, computers: [name] }`. `mount`: where its disk belongs.
- `others`: `{ nodeId, computer, name, path, state, disk, freeBytes, sizeBytes, failure }`; `state` also `available` when not connected.
- Any other failure of an action rejects the call; the bridge gives `code`, and the page shows "It didn’t work. View log has the details."

**Every refusal and failure.** The code and its values come from the owner named; the page writes the sentence of the screens. `{root}`, `{this Mac}`, `{macOS}`, `{where}` and `{name}` the page knows itself.

| Where | Code | Values | Sentence (start) | Decided by |
| --- | --- | --- | --- | --- |
| `refused.name` | `missing` | — | Enter a name. | Part |
| | `invalid` | — | Use lowercase letters, … | Part |
| | `inUse` | `computer` | {computer} already shares a folder named … | Part, from the last answers |
| `refused.folder` | `missing` | — | Enter the folder to share. | Part |
| | `notFull` | — | Enter the full path, … | Program |
| | `sharedLocation` | — | {root} is where shared folders appear. … | Program |
| | `systemDisk` | — | / is the whole system disk. … | Program |
| | `wholeDisk` | `path`, `example` | {path} is a whole disk. … | Program |
| | `noDisk` | `mount` | No disk is connected at {mount}. … | Program |
| | `system` | `path` | {path} is a system folder. … | Program |
| | `keys` | `path` | {path} holds keys or passwords. … | Program |
| | `containsKeys` | `path`, `found` | {path} contains your keys and passwords ({found}). … | Program |
| | `notWritable` | `path` | AutoByteus can’t write to {path}. … | Program |
| `shareFailure` | `notAllowed` | `disk` | {macOS} doesn’t let AutoByteus use {disk}. … | Program, when it opens the folder |
| | `failed` | — | It didn’t work. … | Part |
| `others[].failure` | `nameUsedByOther` | `computer` | {This Mac} already uses a folder named {name}, from … | Part |
| | `nameUsedByOwnShare` | — | {This Mac} shares a folder named {name} itself. … | Part |
| | `failed` | — | It didn’t work. … | Part |

`shareFailure` goes when the next Share starts; the page hides it when a field changes. `failure` goes when Connect starts again, and the two name failures also when the name is free. macOS refusing the connected folder is not a failure but the state `notAllowedHere`.

```jsonc
// share, both fields wrong
{ "refused": { "name": { "code": "inUse", "computer": "Office Mac" }, "folder": { "code": "containsKeys", "path": "/Users/a", "found": ".ssh" } } }
// state.others, after Connect with a name in use
[{ "nodeId": "srv_a", "computer": "Office Mac", "name": "projects", "state": "available", "failure": { "code": "nameUsedByOther", "computer": "linux-box" } }]
```

### 6. The program's commands (`F:`)

| Command | Input → output |
| --- | --- |
| `check <folder>` | → one JSON object: `{ exists, disk, freeBytes, sizeBytes, volume }` or `{ refused: { code, path?, example?, mount?, found? } }`, the program's rows of the table in part 5. Asks only what needs no permission from macOS |
| `disks` | → `[{ name, path, freeBytes, sizeBytes }]` |
| `share --socket <s> [--make]` | stdin: `share.json`'s content, then stays open. stdout, a line at every change: `{ state, disk, mount, freeBytes, sizeBytes, volume }`, `state` `ok`, `diskAway`, `notAllowed` or `folderGone`. Each connection on `<s>` starts with `{ uid, gid, token, system }` and a line end, then NFS records |
| `door --socket <s>` | stdin: `{ token }`, then stays open. stdout: `{ port }` once. On macOS it repeats an answer about a file for 0.05 s (part "The door repeats an answer"). Each connection on `<s>` is a new stream; it replaces the one before. While none is there, calls are held, then fail (DS-005) |
| `look <path>` | → `{ allowed }` (macOS: may AutoByteus open the mounted folder) |

Each exits when its stdin closes.

### Identities, invariants, lifecycle

- At most one own share per computer; at most one entry per name under the shared location, own or connected.
- A connection record is made when its mount works; Disconnect or Dismiss removes it. `ended` is set when the storage computer says it has no such share, has no such extension, or is no longer an own node. An ended connection is not mounted.
- `share.json` is made when sharing works, and removed by Stop sharing.
- "Set up" is never recorded: it is read from the shared location and, on Linux, the helper.
- A token is used for one mount and then refused.
- **What is encrypted:** the whole stream, so every name, content and token of file work. Not encrypted on a plain network, signed only, as messages between nodes today: the ask (a share's name, disk name, free space), and the names and paths of files an agent sends to an agent on another own node.

### Examples

```jsonc
// ask, connecting → storage
{ "fromNodeId": "srv_b", "toNodeId": "srv_a", "extensionId": "shared-file-system", "input": { "kind": "share" } }
{ "accepted": true, "nodeId": "srv_a", "output": { "share": { "name": "projects", "state": "diskAway", "disk": "BigDisk", "freeBytes": null, "sizeBytes": null } } }
// connections.json
[{ "nodeId": "srv_a", "nodeName": "Office Mac", "name": "projects", "ended": false }]
// shares, on the storage computer
{ "skillLinksDir": "/Volumes/autobyteus-files/.skills", "shares": [{ "from": null, "name": "projects", "path": "/Volumes/autobyteus-files/projects", "folder": "/Volumes/BigDisk/shared", "state": "ok" }] }
// one message, a copy and a file in a share
"files": [{ "sha256": "9f…", "size": 120, "name": "a.txt" }, { "sharedFolder": { "nodeId": "srv_a", "name": "projects" }, "path": "site/index.html", "name": "index.html" }]
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Leave the folder field; Share; every refusal at once | `checkFolder`; `share` refused `{ name?, folder? }` | — | Yes |
| UC-001 | Step waits, closed, tried again, cancelled | `step` | — | Yes |
| UC-001 | Sharing; macOS says no | program `state`; `shareFailure` | `share.json` after success only | Yes |
| UC-002 | List; connect; name in use; failure | ask; `others.failure` | `connections.json` | Yes |
| UC-003 | Menu, storage and connected | `shares` | — | Yes: `from: null` for the own share |
| UC-004 | Away, off, disk, permission there and here, low space | `reason`; ask `state`; sizes; `look` | — | Yes |
| UC-002, 004 | Folder gone, seen by the others | ask and open `folderGone` | record stays | No at first (AR-006): the answer table of part 4 |
| UC-006 | Asked before the start is done | `starting`; records at first use | — | No at first (AR-003): `noShare` would have ended the connection |
| UC-007 | A teammate's node; a path that leads out | `isOwnUserNode`; `localPath` | — | No at first (AR-002) |
| UC-008 | Sharing begins or ends with an agent running | `sharesChanged` | links | No at first (AR-004) |
| UC-003 | An agent starts in an ordinary folder while the extension cannot answer | `known-shares.json` | links as today | No at first (AR-009) |
| UC-006 | Agents are brought back before the extension has started | `known-shares.json`, then `shares` | — | No at first (AR-010) |
| UC-008 | Turned off, an agent starts there, turned on | `known-shares.json`: still a share | link in `.skills` | No at first (AR-004) |
| UC-004 | Folder deleted while the disk is there | program `state` | — | No at first: `folderGone` added (DEC-834-19) |
| UC-005 | Stop there → "No longer shared"; Dismiss; Turn off text | open refused `noShare`; `turnOffWarning` | `ended`; removal | Yes |
| UC-006 | Restart with the storage away | both records | — | Yes |
| UC-006 | The program restarts, others have files open | `secret` | — | Yes (P-7) |
| UC-007 | Connected, not connected, mixed | `sharedFiles`; `files` | — | Yes |
| UC-008 | Workspace in a share, by either path | `path`, `folder`, `skillLinksDir` | links | No at first: `skillLinksDir` added, so core has no path of its own |

- **Checks run against real dependencies:** stream, door, server, helper (evidence 09 to 12); the opening in exactly the order of part 3, the handed-over connection and blocking calls on Linux and macOS (evidence 13).
- **Changes caused by the validation:** the rows marked "No at first"; `folder` in `shares`; `code` in the bridge's failed answer.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- **Stored subject:** two new files of the extension, and one of core, `known-shares.json`. No existing record changes. `files` of a message exist only on the wire.
- **Decision:** Not Affected. The NFS tool's saved state is left where it is; nobody uses it (DEC-834-06).

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 Share | Primary | UC-001 | - | Page, Share | Folder served and linked | Extension: Own share |
| DS-002 Connect | Primary | UC-002 | - | Page, Connect | Folder mounted | Extension: Connections |
| DS-003 A file call | Primary | UC-003 | - | An agent's read or write | The disk | Program: share |
| DS-004 Choose the folder | Primary | UC-003 | - | Workspace menu | A run in the folder | Existing workspace path |
| DS-005 Link lost and back | Bounded local | UC-004 | DS-003 at the door | Stream closes or falls silent | Calls answered or sent again | Program: door |
| DS-006 State | Return-Event | UC-001 to 006 | DS-001, DS-002 at the extension | Program, ask (DS-011), stream's end | Page and card | Extension |
| DS-007 End | Primary | UC-005 | - | Action or `stop(ctx)` | Nothing mounted | Extension |
| DS-008 Start | Primary | UC-006 | - | `start(ctx)` | Mounted again | Extension |
| DS-009 Send a file | Primary | UC-007 | - | An agent's message or delegation | A path the receiver can open | `OutgoingFiles` / `ReceivedFiles` |
| DS-010 Expose a skill | Primary | UC-008 | - | Run preparation | The agent finds its skill | `WorkspaceSkillMaterializer` |
| DS-011 Ask the others | Bounded local | UC-002, 004 | DS-006 at the extension | `start(ctx)`; the page | The last answer of each node | Extension: Other computers |
| DS-012 Sharing begins or ends | Return-Event | UC-008 | DS-001, DS-007 at the extension | The own share's record is written or removed | The links of running agents are where they belong | `WorkspaceSkillMaterializer` |
| DS-013 An agent starts in a share | Primary | UC-003, 004 | - | Any start or restore of a run | The agent runs in the real folder, or the chat shows the sentence | `WorkspaceManager` |
| DS-014 Agents come back after a restart | Primary | UC-006, 003 | - | The node listens | Each run is back in its folder | `RunsBackAfterRestart` |

## Primary Execution Spine(s)

- **DS-001:** `Page → extensionPageBridge → /rest/extensions/…/actions/share → ExtensionCalls → part: share → program check → Shared location: ready or step → program share → link → share.json → ctx.sharesChanged (DS-012)`
- **DS-002:** `Page → … → part: connect → Shared location: ready or step → program door → ownNodes.open → [PeerExtensionClient → PeerConnector (route, signature) → StreamCarrier → carrier ══ route → ExtensionChannelReceiver → StreamCarrier → carrier → ExtensionCalls → part: fromOwnNode.open] → both carriers join: door, program share → mount → look (Mac) → connections.json → ctx.sharesChanged`
- **DS-003:** `agent, terminal or the node itself → OS → door → carrier ══ carrier → program share → disk`, and back. No node's main thread is on this path.
- **DS-004:** `ChatWorkspaceMenu → fileSharesStore → GraphQL fileShares → FileShares → part: shares`; the choice → existing `{ kind: "folder", rootPath }`.
- **DS-007:** `action or stop(ctx) → Connections: end stream, unmount, stop door → Own share: remove link, stop program → records → ctx.sharesChanged (DS-012)`
- **DS-008:** `ExtensionManager.startEnabled → start(ctx) → Shared location: remove leftover mounts → Own share: link → ctx.sharesChanged → Own share: program → Connections`
- **DS-009:** `tool → OutgoingFiles.send → open and check (as today) → channel.isOwnUserNode(node): no → all as copies (today's path) → yes: FileShares.shareOf → channel.receivedFilesStatus(files, sharedFiles) → upload the rest (as today) → message → gateway → ReceivedFiles.accept(files, from) → FileShares.localPath → root → plan → agent`
- **DS-010:** `run preparation → WorkspaceSkillMaterializer → FileShares.shareOf(workspace), from KnownShares → link in skillLinksDir → SharedWorkspaceSkillEntry → agent program`

## Return Or Event Spine(s) (If Applicable)

- **DS-006:** `program line, stream close, ask answer → Own share / Connections state → state action (page, about once a second) and status() (card)`. The page sends `statusChanged` when what it shows changed.
- **DS-012:** `part → ctx.sharesChanged → part: shares → KnownShares → each WorkspaceSkillMaterializer: settle its held links`. The part's action answers after it.
- **DS-013:** `start or restore → runtime's resolver → WorkspaceManager.getOrCreateRunWorkspace → FileShares.unavailable(folder) → in no share: null at once, nothing asked → in a share: part: shares → usable: null; coming: ask again, up to 10 s; else the sentence → RunFolderUnavailableError → ACTIVATION_FAILED with its text → the error in the chat`
- **DS-014:** `node listens → RunsBackAfterRestart: folders of each run → outside every share: RestartResumer, then RunningRunRestorer, as today → in a share, per share: ask FileShares.availability every 5 s → usable → RestartResumer, then RunningRunRestorer, for its runs`

## Bounded Local / Internal Spines (If Applicable)

- **DS-005, in the door:** `stream gone → hold calls → (≤ 5 s) new stream → send the waiting calls again` or `(> 5 s) answer every call with an I/O error at once, until a stream is there`. At most 16 MB of calls and answers are on the way; reading resumes below 8 MB. It matters because this is what keeps an agent from hanging.
- **DS-011, in the extension, one loop per own node:** `due → ownNodes.ask({ kind: "share" }), at most 5 s → keep the answer (or the reason) → states → due again 5 s after the answer`.
  - Nodes with a connection record: always, also with no page open, because the card, the menu and the free-space warning need it. All other own nodes: only while the page is open, which means its `state` was read in the last 5 s; the first read asks at once.
  - Also at once: when a stream was joined or has ended, and when `ownNodes.list()` (read every 5 s) names a new node.
  - Never two questions to one node at a time; a slow or missing node delays no other. An answer after `stop(ctx)` is dropped.
  - So a new share appears within 10 s (AC-001: up to 5 s until asked, then the answer). A node that did not answer is asked in the same rhythm.
  - It ends at `stop(ctx)`, or for a node that is no longer listed.
- **In the extension, per connection:** `ownNodes.open(…, the door's socket) → joined → ended → wait 1 s → open again`. `noShare`, `notInstalled` and `notOwnNode` end the loop. It decides how fast a connection comes back (1 s and the opening); DS-011 only shows states.
- **In the node, the carrier's life (`StreamCarrier`):** started at the first stream, one for all streams, kept until the node ends. If it dies, every stream's `ended` resolves, the loops above open again, and that starts a new one. The carrier exits by itself when the node is gone.
- **In the program's share side:** `every second: write waiting files to the disk; look whether the disk and folder are there; report a change`.
- **Liveness of a stream, in both carriers:** a ping every 2 s; 6 s without any received byte ends it, looked at every second. Together with the 5 s hold a frozen storage gives errors after about 12 s (P-6; 13 s measured when looked at every 2 s, evidence 13). A node whose main thread is busy no longer misses a ping.

## Spine Narratives (Mandatory)

| Spine | Narrative | Governing Owner | Off-Spine |
| --- | --- | --- | --- |
| DS-001 | The part checks name and folder and answers every reason at once. If the shared location is not there, it asks for the one step and waits. It starts the program, which opens the folder (macOS may ask now), makes it when it is new, and reports `ok`. Then `/Volumes/autobyteus-files/<name>` becomes a link to the folder, so the path works on this computer too, and the record is written | Own share | Folder rules (program), step |
| DS-002 | The part makes a token, starts a door and asks for a stream to the storage part, joined to the door's socket. The storage part checks the name and names its program's socket, with the account and the token as the first line. The operating system mounts the door's port with the token. On a Mac `look` finds out whether macOS lets AutoByteus open it | Connections | Token, mount options |
| DS-003 | The operating system's file client sends calls to the door. The door gives each its own number and sends it over the stream. The program checks the account, finds the file and answers. The caller may be the node's own main thread: then the node waits as a program would, a few milliseconds when the storage is there (evidence 13), and the call is answered without it. With a lost storage see "The node's own calls" below A call that changes names is answered from memory when it comes twice | Program | Flush, handles |
| DS-007 | In order: the stream ends, the folder is unmounted by force, the door stops. When macOS refuses the folder (`denied`), it is unmounted before the stream ends ("When macOS refuses the folder"). The empty folder stays locked while the extension is only off, and is removed at Disconnect if macOS allows it (SR-015). All mounts at once, within 5 s | Extension | — |
| DS-009 | A file is opened and checked as today. If the other node is the owner's own and the file's resolved path is in a share, that node is asked whether it can use the file: it knows the share, the share is usable, and the file is there with that size (it looks for up to 5 s, because a file client keeps names for 3 s). Yes: the message carries the reference. No: it is copied as today. The receiving node turns a reference into its own path | `OutgoingFiles`, `ReceivedFiles` | RF-3 unchanged |
| DS-010 | For a workspace in a share, the link to the skill is made in `.skills` of the shared location, which is a folder of this computer, under a name made from the shared path. The entry in the workspace is a link to that name: the same text on every computer, valid where an agent uses the skill. While the folder is shared it is never removed |
| DS-012 | When the own share begins, agents may already work in the folder with ordinary links. Each materializer goes through the links it holds: for one whose workspace is now in the share it makes the link in `.skills`, then replaces the entry in one step (rename), so the running agent finds its skill at every moment. This happens before Share answers, so before another computer can connect. When the share ends, the same step makes the held entries ordinary links again | `WorkspaceSkillMaterializer` | — |
| DS-013 | Before a runtime touches the folder, the workspace manager asks for it. For a folder in no share that is a look at core's own list, and nothing depends on the extension. For one in a share the extension answers from its memory; the lost folder is not touched, so the node does not wait. `connecting`, `starting` and an Update that runs count as coming. A refused start has sent nothing: the user sends the message again. A running agent is not checked: its tools get the errors of DS-005. The real folder of the own share is an ordinary folder of this computer and is not checked | `WorkspaceManager`; list and sentence: `FileShares` | — |
| DS-014 | The two existing owners stay as they are, with the runs to handle as an argument. The new owner in front of them decides when: runs outside every share at once; the runs of a share when it is usable, first the woken ones, then the idle ones, so a reminder is not lost. It waits as long as the node runs, because each run's guards are asked when its turn comes: one the user stopped, archived or wrote to meanwhile is left out as today. A share that is no longer known ends the wait, and its runs are left as stopped, with their reminder for the next message. At the node's end the wait ends; runs a person started stay in the running-run record and are taken at the next start, idle; a delegated run is not in that record and keeps only its reminder, for its next message. A Team or Org with folders in several shares waits until all of them are usable | `RunsBackAfterRestart` | — |

**The node's own calls in a shared folder, walked:**

| Call | Storage there | Storage lost |
| --- | --- | --- |
| Starting an agent, a terminal or a command there (`statSync`, then a start with that folder) | 3 to 9 ms (evidence 13) | The first call waits for the hold, then an error; every further call fails at once |
| Starting an agent whose share is known to be away (DS-013) | As above | No wait: refused before the folder is touched. Only a start in the seconds before the loss is noticed meets the row above |
| File tools of an AutoByteus agent, the file view, preparing skills | 2 to 20 ms; as long as the write itself for a big one | The same |
| The menu, the extension's page and card | Never touch the folder | The same |

While one of these waits, the whole node waits with it: at most 5 s, or about 12 s when the storage is frozen (a sleeping Mac), **once per loss**, because after the hold the door answers at once. Accepted: it is inside AC-010's limit, it ends by itself, and chats go on. Making those calls wait elsewhere is a change of many places that also serve ordinary folders: FU-834-02.

## Spine Actors / Main-Line Nodes

Extension part (Own share, Connections, Shared location, Other computers); program (share, door); `PeerExtensionClient`; `StreamCarrier` and its carrier process; `ExtensionChannelReceiver`; `ExtensionCalls`; `FileShares`; `OutgoingFiles`; `ReceivedFiles`; `WorkspaceSkillMaterializer`; `WorkspaceManager`; `RunsBackAfterRestart`.

## Ownership Map

```text
PeerExtensionClient (S:remote-collaboration/channel/peer-extension-client.ts; planned)
- Decides: which peers an extension may reach (with isOwnUserNode); how an outcome is named (reason)
- Holds or writes: nothing. Creates: outgoing asks; asks StreamCarrier for streams
- Used by: ctx.ownNodes; DS-002, DS-006
- Does not own: the route (PeerConnector), the signature (PeerRequestSigner), the encryption and the bytes (StreamCarrier)

StreamCarrier (S:remote-collaboration/channel/stream-carrier/stream-carrier.ts; planned), in the node
- Decides: when the carrier process runs; which connection object belongs to which stream
- Holds: the process, its certificate's fingerprint, the open streams' `ended`
- Interface: open(way, headers, peerKey, input, to); accept(socket, accepted, pinned, decide); close()
- Used by: PeerExtensionClient (opens), ExtensionChannelReceiver (accepts)

carrier process (S:remote-collaboration/channel/carrier-process/carrier-process.ts; planned), a child of the node
- Decides: encryption, both fingerprints, liveness, the opening line, joining two sockets
- Holds: its certificate with the key, made at its start; the open streams
- Gets: addresses, signed headers, the relay's port and credential, the peer's public key. Never the node's key, never logs input
- Environment: only PATH and ELECTRON_RUN_AS_NODE
stream-carrier/carrier-messages.ts: the messages between the two

ExtensionChannelReceiver (S:remote-collaboration/inbound/extension-channel-receiver.ts; planned)
- Decides: whether a call from a peer reaches the extension
- Publishes to: ExtensionCalls, StreamCarrier. Used by: the two routes
- Does not own: who the caller is (gate, PeerGateway.admit)

PeerGateway (S:remote-collaboration/channel/peer-gateway.ts; existing, modified)
- Now: admission of every peer request, and the request parsers (133-351)
- After: admission; `admit` is public for the new receiver; parsers in peer-request-parsers.ts

PeerConnector (S:remote-collaboration/channel/peer-connector.ts; existing, modified)
- After: a relayed target also names its relay (port, credential), so that the carrier opens the tunnel itself. openRelayTunnel moves to relay-tunnel.ts, used by both

isOwnUserNode (S:remote-collaboration/domain/peer-node.ts; existing file, new function)
- Decides: paired, `own`, not an agents' computer. The one rule for the channel and for files by reference, in both directions

ExtensionCalls (S:extensions/services/extension-calls.ts; planned, taken out of ExtensionManager)
- Decides: installed, on, not busy, has it (callAction 202-226); runs actions and fromOwnNode calls
- Used by: ExtensionManager.callAction, ExtensionChannelReceiver

ServerPartHost (existing, modified)
- After: gives `ownNodes`, `shortDir` and `sharesChanged` to the role; checks fromOwnNode's shape; passes the two status fields

FileShares (S:file-shares/file-shares.ts; planned)
- Decides: whether a path is in a share and where it is there (from KnownShares, never asking the extension); whether a
  share is usable, and the sentence when it is not; that a path from another node stays in the share
- Holds: KnownShares and the listeners of changed(). For usability it asks `shares` each time, at most 2 s
- `availability(folder)`: `outside`, `usable`, `coming` or `away`, the last two with the sentence. `unavailable(folder)`:
  the same with the wait of 10 s, for the workspace manager. Both compare the path as given with the shared path and
  resolve no link, because that would wait on a lost folder: a workspace behind the user's own link is not recognised
- Answers when the extension cannot: not installed: no shares. Off, updating, or no answer: `list` is empty and logged,
  files go as copies, and a start in a share gets its sentence. Folders outside a share never notice
- Needs: the role's call, and this node's ID (NodeIdentityService, as the peer gateway) for the own share
- Used by: GraphQL, OutgoingFiles, ReceivedFiles, the materializers

KnownShares (S:file-shares/known-shares.ts; planned)
- Its file (contract part 4) and the same list in memory; read at the first use. A failed write is logged; memory leads
- Writes the file itself: a temporary file beside it, then rename, one write after the other, as `ExtensionStateStore`
  does. The writers in `run-history` and `persistence` are not used: they belong to the server's import cycle, and
  `file-shares` would join it (ARCH-REV-003). A lost write is made good at the next `start(ctx)`

WorkspaceManager (existing, modified)
- After: `getOrCreateRunWorkspace` asks the run folder check and throws RunFolderUnavailableError with its sentence. It
  knows no shares: `useRunFolderCheck({ unavailable(folder) })` is set once by `composeFileShares`, as
  `useApplicationRunVisibility` is today. Not set (a test without a host): no check

RunsBackAfterRestart (S:restart-resume/runs-back-after-restart.ts; planned)
- Decides: which runs come back now and which wait for a share; the order of the two owners for each group; the end of a wait
- Needs: `foldersOf(root)` (RunOwnAgentsReader: an Agent's, all members' of a Team, the units' of an Org; unreadable: none,
  the check of DS-013 still guards the start), `availability` of FileShares, and the two owners
- Used by: server-runtime, in place of its two calls

OutgoingFiles (existing, modified)
- After: also decides reference or copy per file (a node that is not the owner's own: always copies); limits and repeated names count copies only

ReceivedFiles (existing, modified)
- After: `accept(files, from)` replaces `verify`: checks copies as today, answers and checks references (from own nodes only), and gives the roots local files

WorkspaceSkillMaterializer (existing, modified)
- Now: the link's place is `<workspace>/<tool folder>/skills/<name>`
- After: it asks where the link belongs; in a share it also ensures the workspace's entry. It listens to FileShares.changed
  and settles its held links (DS-012). A registry entry knows whether its link is in `.skills`; its release then removes
  only that one, and only when no other held path uses it
SharedWorkspaceSkillEntry (S:agent-execution/backends/shared/shared-workspace-skill-entry.ts; planned)
- Decides: the link's name in skillLinksDir; what may be done with the workspace's entry; which held paths use a link in
  `.skills` (the same folder can be held by its real and its shared path)

Extension part (E:shared-file-system/server/index.mjs; planned), by section
- Records: share.json, connections.json, written whole; read once, by whichever call comes first
- Program: download, pins, running its commands
- Shared location: ready? step; lock; mount, unmount, link; leftovers (one Mac and one Linux variant)
- Own share: the share's life and state; answers ask and open; who is connected (`joined`, `ended`)
- Connections: each connection's door, loop, mount, state
- Other computers: the loop of DS-011; the last answers
- Card texts: status line, translations, turn-off text
- Contract object: only calls the sections

Program (F:; the NFS project, refactored)
- internal/folder: may this folder be shared; which disk; its identity; external disks
- internal/share: the folder's life, file identities, open files, flushing, disk watch
- internal/nfs: the protocol; calls into share
- internal/door: the local port, token, hold, resend, window, and the answer it repeats for a moment
- cmd/autobyteus-file-server: commands

fileSharesStore (W:stores/fileSharesStore.ts), ChatSharedFolderOptions.vue (planned): the menu's group
extensionPageBridge, ExtensionPageFrame, ExtensionCard, ExtensionDialogs, extensionsStore (existing, modified)
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Owner Behind It | Why | Must Not Own |
| --- | --- | --- | --- |
| Routes in `S:api/rest/remote.ts` | `ExtensionChannelReceiver` | HTTP binding, open-socket registration | Who may call |
| `S:api/graphql/types/file-shares.ts` | `FileShares` | GraphQL | States |
| `ExtensionManager.callAction` | `ExtensionCalls` | Existing callers keep one boundary | The checks |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | If Misplaced |
| --- | --- | --- | --- | --- |
| The one step | DS-001, 002 | Shared location | Mac: `osascript` with administrator rights makes the location for this user. Linux: the shown command | Part of connect, it would be asked twice |
| Folder rules | DS-001 | Program `folder` | Refusals and the list of places with keys (DEC-834-14) | In the page: could be bypassed |
| Handles | DS-003 | Program `share` | File identities that survive renames, restarts and exFAT | — |
| Encryption and liveness | DS-002, 003 | The carrier process | See the contract | In the extension: every extension would write its own |

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| Route, signature, check of a peer | `remote-collaboration/channel` | `peer-connector.ts:115`, `peer-request-signer.ts`, `peer-gateway.ts:463` | Reuse; a relayed target also names its relay |
| A child process of the node with messages | `fork(`, `spawn(process.execPath` | `file-explorer/watcher/runtime/watcher-runtime-client.ts:100` (`fork` of a built file, also inside the desktop app) | Same way to find and start the entry file. Its client is the watcher's own: not reused |
| Give an accepted connection to it | Node's `child.send(message, socket)`; `@fastify/websocket` | It takes an upgraded HTTP connection, by network or Unix socket (evidence 13). The plugin upgrades in its route handler, so the route takes the connection in a `preHandler` before that | Used |
| Close on unpair | `registerOpenSocket` | `node-access-gate.ts:131` | Reuse: it takes any object with `close`; here it ends the stream in the carrier. The opening side ends because the other side closes and the peer is no longer own |
| A certificate | "certificate" | `node-https/self-signed-certificate.ts:17`; `NodeCertificate` (stored; its existence turns node HTTPS on) | Reuse the first, not the second |
| Compare a certificate's fingerprint | "fingerprint" (autobyteus-916) | `autobyteus-ts/src/node-certificate/certificate-fingerprint.ts` (`certificateFingerprint`) | Reuse: one fingerprint format in the product |
| Encryption by the node's own TLS port (autobyteus-916, MCP gateway) | `node-https-port.ts`, `pinned-fetch.ts` | One client checks one server by a fingerprint a person copied. The port speaks TLS only when a stored certificate exists. Peers are paired by their existing address, mostly http, and hold no fingerprint of each other | Not used for the channel: it would add the fingerprint to every existing pair's stored record, and does not work behind a gateway that ends TLS itself. The channel gets both certificates from two signed messages at each opening and stores nothing |
| Role lookup | `ComputerEngineRole` | `computers/computer-engine-role.ts` | Same shape |
| Shared folders | "shared folders" | `computers/computer-folders.ts` (folders given to agents' computers) | Another subject: new module, name "file share" |
| Folder window | `pickFolderPath` | `composables/useNativeFolderDialog.ts` | Reuse |
| Short folder for sockets | `shortDir` | `extension-manager.ts`, role `computer-engine` | Extend to this role |
| Disk identity, signing | NFS project | `internal/platform/source*.go`, `volume_*.go`, `packaging/sign-macos.sh` | Keep, adapt |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Action |
| --- | --- | --- | --- | --- |
| The shared folder | file share; `FileShare` | Yes | Yes; the UI says "shared folder" | Glossary |
| "Computer" | In the page's texts: a computer of the owner. In code it is an agents' computer | — | Risk | Code says node; the function is `isOwnUserNode` |
| The program | `autobyteus-file-server` | Yes | The repository is renamed with it | "NFS" stays only for the protocol package |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "Own node, not a computer" | `PeerExtensionClient`, `ExtensionChannelReceiver`, `OutgoingFiles`, `ReceivedFiles` | One owner | One rule for the channel and for files, two directions | `isOwnUserNode` |
| 1 | Installed, on, not busy | `ExtensionManager.callAction`, the receiver | One owner | — | `ExtensionCalls` |
| 1 | A path stays inside a folder | `OutgoingFiles.isInside`, `FileShares.localPath` | Separate | One protects the sender's workspace, one a share against another node's path; either can change alone | — |
| 1 | Liveness | The carrier, the door | Separate | The stream says whether the link lives; the door how long callers wait. A longer hold changes only the door | — |
| 1 | The shared location's path | Extension, core | One owner | Core reads `path` and `skillLinksDir` | Added to `shares` |
| 1 | Folder rules | `check`, `share` command | One owner | `internal/folder`, called by both; Share checks again | — |
| 2 | Is a share usable | Extension state, `FileShares` | One owner | `FileShares` maps states to yes, coming or no, never finds out itself | — |
| 2 | Which folders are shares | The extension's records, `KnownShares` | Separate | The records say what the user decided and hold secrets; the list is what core needs when the extension cannot speak. One writer each; the list is written only from the extension's answer, at every change and every start | `sharesChanged` |
| 2 | When a run comes back | `RestartResumer`, `RunningRunRestorer`, `RunsBackAfterRestart` | Separate | The first two know how a run comes back and whether it may; the new one only when. A longer wait changes only the new one | They take their runs as an argument |
| 2 | Wait for a share | `FileShares.unavailable` (10 s), `RunsBackAfterRestart` (no limit) | Separate | Someone waits for an answer in the first case only. Both read `availability` | — |
| 2 | Is it mounted | A flag, the kernel's list | One owner | The kernel's list | No flag |
| 2 | The share's state on the connecting side | Last ask, stream end, `look` | One owner | Connections decides in this order: ended, off or away, there not allowed or disk away, here not allowed, connecting, connected | — |
| 3 | — | — | — | Nothing new | — |

## Ownership Boundaries

- No byte of a stream passes through a node's main thread or through extension code.
- Core never knows what the extension says, only who may say it. The extension never knows how a node is reached.
- The extension never touches a mounted folder with its own file calls: a dead mount would stop the node. It reads the kernel's list and lets the program `look`.
- Only the program reads and writes files; only the operating system's tools mount.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `StreamCarrier` | The process, its messages, handing over a connection | `PeerExtensionClient`, `ExtensionChannelReceiver` | A WebSocket or TLS to a peer's extension in the node's own process |
| `ctx.ownNodes` | Peers, route, signature, encryption, the carrier | The part | The part reading `peers.json` or opening sockets to nodes |
| `ExtensionCalls` | Loaded parts | Manager, receiver | The receiver loading a part |
| `FileShares` | The role action | GraphQL, files, skills | `callAction("shares")` elsewhere; the literal path |
| Shared location (section) | `mount`, `umount`, `sudo`, `osascript` | Own share, Connections | Mount commands elsewhere |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| `remote-collaboration/channel/peer-extension-client.ts` | `peer-connector`, `peer-request-signer`, `stream-carrier/stream-carrier`, `settings/peer-directory` (type), `domain/peer-node` | DS-002 | Allowed |
| `channel/stream-carrier/stream-carrier.ts` | `carrier-messages.ts` | DS-002 | Allowed. Not `channel/carrier-process/`: it starts that file, no file imports it |
| `channel/carrier-process/carrier-process.ts` | `channel/stream-carrier/carrier-messages.ts`, `channel/relay-tunnel.ts`, `node-https/self-signed-certificate.ts`, `autobyteus-ts/node-certificate/certificate-fingerprint.ts`, `ws` | DS-002, 003 | Allowed; nothing else of the server (it must start fast and hold nothing) |
| `channel/peer-connector.ts` | `channel/relay-tunnel.ts` | DS-002 | Allowed |
| `remote-collaboration/inbound/extension-channel-receiver.ts` | `channel/peer-gateway`, `channel/stream-carrier/stream-carrier`, `pairing/node-key.ts` (signs `accepted`), `domain/peer-node`; the extensions by its own structural type | DS-002 | Allowed |
| `remote-collaboration/**` | `extensions/**` | — | Forbidden |
| `extensions/**` | `remote-collaboration/**` | — | Forbidden: `ownNodes` is a type of `server-part-host.ts`, filled by the composition |
| `compositions/extensions-composition.ts`, `build-studio-server.ts` | both | Wiring | Allowed |
| `file-shares/**` | nothing outside `file-shares` (`node:` modules only) | — | Allowed. `FileShares` states what it needs as its own types: `shares()` and `ownNodeId()` |
| `compositions/file-shares-composition.ts` | `file-shares`, `extensions` (the role's call), `remote-access` (`NodeIdentityService`), the type of `WorkspaceManager` | Wiring | Allowed |
| `workspaces/**`, `restart-resume/**` | `file-shares/**` | — | Forbidden: each states the function it needs as its own type; the compositions pass it |
| `agent-collaboration/execution/remote/outgoing-files.ts`, `remote-collaboration/inbound/received-files.ts` | `file-shares/file-share.ts`; the type of `FileShares` | DS-009 | Allowed. The object is a constructor argument, given as an access function by `composeRemoteFiles`, as its channel is today |
| `agent-execution/backends/shared/workspace-skill-materializer.ts`, `shared-workspace-skill-entry.ts` | `file-shares/file-share.ts`; the type of `FileShares` | DS-010, 012 | Allowed. The object is a constructor argument |
| `agent-execution/backends/{claude,codex,grok}/*-workspace-skill-materializer.ts`, `deepseek-harness/deepseek-harness-agent-run-backend-factory.ts` | `processFileShares` of `file-shares/file-shares.ts` | DS-010 | Allowed: these four make the process-wide materializers, as they read `SkillService.getInstance()` there today |
| everything else | `processFileShares` | — | Forbidden |
| `F: internal/nfs` | `internal/share` | DS-003 | Allowed |
| `F: internal/share`, `internal/door` | `internal/nfs` | — | Forbidden; the record format they share is `internal/xdr` |

`pnpm check:module-cycles` must show no new or grown group and no new pair. The reviewer ran it on stubs with every planned import of the server and the web app: exit 0, no group grows (`review-evidence/arch-rev-004/`). It lists some new edges between folders of the existing group for review only; each needs its line at delivery (TESTING.md).

| Contract | Owner | Imported By | Step |
| --- | --- | --- | --- |
| Extension contract 5 | `docs/modules/extensions.md`; types in `server-part-host.ts` | The part follows the document | All |
| `shares` answer | the same document | `file-shares.ts` (reads strictly) | DS-004 |

**Collaborators and process-wide bindings.** Constructor arguments from the composition root everywhere, with one exception: the four skill materializers are process-wide. The Claude and Codex ones are made while the host is built, before the extension manager; the other two at their first use. All four therefore get an access function, `() => processFileShares()`, and call it at their first acquire, not before. `processFileShares()` returns the one `FileShares` of this process and **throws when no host has given one**. A materializer registers with `onChanged` at its first acquire too, before it enters its first link: earlier it holds nothing that could be settled.

Every host gives one before it listens, by `composeFileShares({ extensions, ownNodeId, workspaces, dataDir })`, which also gives the workspace manager its run folder check. The studio calls it right after `composeNodeExtensions`. `extensions` is required and is the extension manager or `null`; the standalone application host passes `null`, as it passes `channel: () => null` to `composeRemoteFiles`. The class is the same; without extensions, or with the extension not installed, it has no shares because there are none. A host that forgets it fails at its first agent start with a skill. Test files that start an agent on the process-wide materializers get it from the test setup.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `peerExtensions.forExtension(id)` → `list`, `ask`, `open` | This extension elsewhere | Binds the id, so a part cannot name another | node ID |
| `ExtensionChannelReceiver.message(body, caller)`, `.stream(query, caller, connection)` | A peer's call | Admission, own node, then the part; for a stream the hand-over | envelope |
| `StreamCarrier.open`, `.accept` | One stream | Carry it outside the node's main thread | A number per stream, only between node and carrier |
| `RemoteRunChannel.isOwnUserNode(nodeId)` | A peer | May it be told of shared files | node ID |
| `ExtensionCalls.call / askFromOwnNode / openFromOwnNode` | One loaded part | — | extension id |
| `FileShares.availability(folder)`, `.unavailable(folder)` | A folder a run works in | See the Ownership Map | absolute path, as given |
| `FileShares.list()`, `.shareOf(path)`, `.localPath({ nodeId, name }, inside)` | File shares | `shareOf` → `{ sharedFolder, inside, sharedPath }` or null, by shared path or real folder; `localPath` → the path of a file that is inside the share and there, or null | absolute path; node ID + name |
| `FileShares.changed(shares)`, `.onChanged(listener)` | A share was added or removed | Every listener is awaited; one that fails is logged and stops no other | — |
| `ReceivedFiles.status(files, sharedFiles, from)`, `.accept(files, from)` | Files of one message | `{ ok, files: ReceivedFile[] }` or the missing one; shared files from own nodes only | `SentFile`; the peer |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Risk | Action |
| --- | --- | --- | --- | --- |
| `ownNodes` | Yes | Yes | Low | — |
| `FileShares.shareOf` | Yes | Yes | Medium: a path may be given in two forms | Both forms tested; links resolved by the caller, as `OutgoingFiles` does today |
| `ReceivedFiles.accept` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `remote-collaboration` | The channel | DS-002 | Extend |
| `extensions` | Contract, calls | all | Extend |
| `file-shares` | What core knows about shares | DS-004, 009, 010, 012 | Create New |
| `agent-collaboration/execution/remote` | Files sent | DS-009 | Extend |
| `agent-execution/backends/shared` | Skill links | DS-010 | Extend |
| `E:shared-file-system` | The product | all | Create New |
| `F:` | Serving and reaching files | DS-003, 005 | Refactor |

## Draft File Responsibility Mapping

N/A as a separate table: the first pass equals the target mapping below, after moving `isOwnUserNode` and `ExtensionCalls` out of the files that would have repeated them.

## Reusable Owned Structures Check

| Structure | File | Why Shared | Redundant Removed? | Must Not Become |
| --- | --- | --- | --- | --- |
| `SharedFolderRef { nodeId, name }`, `FileShare`, state words | `S:file-shares/file-share.ts` | Files, GraphQL, skills | Yes | A place for the extension's own states of the page |
| `SentFile`, `ReceivedFile` | `S:agent-collaboration/execution/remote/transferred-files.ts` | Sender, wire, receiver, roots | Yes | — |

`SentFile = TransferredFile | SharedFile`; `SharedFile = { sharedFolder, path, name }`. `ReceivedFile = TransferredFile | { localPath, name }`: after `accept` nobody needs to know shares.

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Overlap Risk | Action |
| --- | --- | --- | --- |
| `SentFile` | Yes | Low: the two kinds have different fields | Parser accepts exactly one kind |
| `FileShare.state` | Yes | Low | Own and connected words are separate lists |

## Final File Responsibility Mapping

See the target mapping; each row names owner, concern and what it must not contain.

## Applied Patterns (If Any)

- Role provider, as `computer-engine`: the extension fills a role, core calls it at use.
- Reconnect loop with one owner per connection (extension).

## Target Subsystem / Folder / File Mapping

**A. The channel and the contract (server)**

| Path | Change | Responsibility | Must Not Contain |
| --- | --- | --- | --- |
| `S:remote-collaboration/channel/stream-carrier/stream-carrier.ts` | Add | Starts the carrier process; opens and accepts streams through it | Encryption, peers |
| `S:remote-collaboration/channel/carrier-process/carrier-process.ts` | Add | WebSocket, TLS with both fingerprints, opening line, liveness, joining the local socket | Peers, extensions, the node's key, settings |
| `S:remote-collaboration/channel/stream-carrier/carrier-messages.ts` | Add | The messages between the two | — |
| `S:remote-collaboration/channel/relay-tunnel.ts` | Add (moved) | `openRelayTunnel` and the relay's type, from `peer-connector.ts` | The route |
| `S:remote-collaboration/channel/peer-extension-client.ts` | Add | `forExtension(id)` | Encryption |
| `S:remote-collaboration/inbound/extension-channel-receiver.ts` | Add | Calls from own nodes | Lifecycle of extensions |
| `S:remote-collaboration/channel/peer-request-parsers.ts` | Add (moved) | The parsers of `peer-gateway.ts:133-351`, and the two new requests | Admission |
| `S:remote-collaboration/channel/peer-gateway.ts` | Modify | Admission | Parsers |
| `S:remote-collaboration/channel/peer-connector.ts` | Modify | A relayed target names its relay | The tunnel |
| `S:remote-collaboration/domain/peer-node.ts` | Modify | `isOwnUserNode` | — |
| `S:remote-collaboration/remote-collaboration-services.ts` | Modify | Builds and offers `peerExtensions`, the receiver and the one `StreamCarrier`; closes it with the server | — |
| `S:api/rest/remote.ts`, `S:api/rest/index.ts` | Modify | The two routes; the stream's route takes the raw connection in its `preHandler` | Rules |
| `S:extensions/domain/extension-description.ts`, `extension-availability.ts`, `extension-item.ts` | Modify | Version 5, the role, the two status fields | — |
| `S:extensions/server-parts/server-part-host.ts` | Modify | `ownNodes`, `sharesChanged`, `shortDir`, `fromOwnNode`, status fields | Peers |
| `S:extensions/services/extension-calls.ts` | Add (moved) | Checks and calls | Lifecycle |
| `S:extensions/services/extension-manager.ts` | Modify | Uses it; `shortDir` for both roles | The checks |
| `S:compositions/extensions-composition.ts`, `build-studio-server.ts`, `remote-collaboration-composition.ts` | Modify | Wiring | — |
| `S:api/graphql/types/extensions.ts` | Modify | `messageTranslations`, `turnOffWarning` | — |

**B. File shares, files by reference, skills (server)**

| Path | Change | Responsibility |
| --- | --- | --- |
| `S:file-shares/file-share.ts`, `file-shares.ts` | Add | Types and path functions; `FileShares`, `bindProcessFileShares`, `processFileShares` |
| `S:file-shares/known-shares.ts`, `share-unavailable-text.ts` | Add | Core's list and its file; state → sentence |
| `S:workspaces/run-folder-check.ts`, `S:workspaces/workspace-manager.ts` | Add, Modify | The check's type and `RunFolderUnavailableError`; the check in `getOrCreateRunWorkspace` |
| `S:restart-resume/runs-back-after-restart.ts` | Add | DS-014 |
| `S:restart-resume/restart-resumer.ts`, `running-run-restorer.ts`, `S:compositions/restart-resume-composition.ts`, `S:server-runtime.ts:270` | Modify | The two take the runs to handle; one call in the runtime, ended at shutdown |
| `S:run-history/store/run-own-agents-reader.ts` | Modify | `foldersOf(root)` |
| `S:compositions/file-shares-composition.ts`; `build-studio-server.ts`, `S:standalone-application-host/start-standalone-application-host.ts` | Add, Modify | Every host gives its `FileShares`, with extensions or `null` |
| `S:api/graphql/types/file-shares.ts` and the schema's list | Add, Modify | Query `fileShares`: `{ computer, name, path, state }`. Open to the credentials that read workspaces, phones included |
| `S:agent-collaboration/execution/remote/transferred-files.ts` | Modify | `SentFile`, `ReceivedFile` |
| `S:agent-collaboration/execution/remote/outgoing-files.ts` | Modify | Reference or copy |
| `S:agent-collaboration/execution/remote/remote-run-channel.ts`, `remote-endpoint.ts`, `remote-message-send.ts`, `remote-run-links.ts`; `S:agent-collaboration/execution/task/task-delegation.ts`; `S:agent-communication/services/peer-run-message-delivery.ts` | Modify | Carry `SentFile` |
| `S:remote-collaboration/domain/remote-requests.ts`, `channel/peer-client.ts`, `channel/peer-gateway.ts:410` | Modify | `sharedFiles`; `SentFile` on the wire; `isOwnUserNode` for the sender; the status handler gets the peer |
| `S:remote-collaboration/inbound/received-files.ts`, `remote-message-receiver.ts` (`:89` calls `verify` today) | Modify | `accept(files, from)`; give roots `ReceivedFile` |
| `S:agent-collaboration/execution/communication/root-communication-port.ts`, `root-communication-engine.ts`; `S:agent-collaboration/execution/services/active-collaboration-root-directory.ts`; `S:services/team-communication/team-communication-port.ts`; `S:agent-team-execution/domain/root-team-run.ts`, `services/team-run-message-delivery.ts`; `S:standalone-agent-run-root/domain/standalone-agent-run-root.ts`, `services/standalone-root-communication-port.ts`, `services/standalone-root-message-delivery.ts` | Modify | Type `ReceivedFile` (`planFor` and its callers) |
| `S:compositions/remote-files-composition.ts` | Modify | Gives `FileShares` |
| `S:agent-execution/backends/shared/shared-workspace-skill-entry.ts` | Add | Place and entry in a share; which held paths use a link in `.skills` |
| `S:agent-execution/backends/shared/workspace-skill-materializer.ts` | Modify | Asks for the place; settles its held links when shares change; releases by where its link is |
| `S:agent-execution/backends/{claude,codex,grok}/*-workspace-skill-materializer.ts`, `deepseek-harness/deepseek-harness-agent-run-backend-factory.ts` | Modify | Pass the lookup |
| `S:agent-execution/backends/shared/workspace-skill-links.ts` | Keep | — |

**C. Web**

| Path | Change | Responsibility |
| --- | --- | --- |
| `W:services/extensions/extensionPageBridge.ts`, `components/settings/extensions/ExtensionPageFrame.vue` | Modify | The bridge's four additions |
| `W:components/settings/extensions/ExtensionCard.vue`, `ExtensionDialogs.vue`, `stores/extensionsStore.ts`, `types/extensions.ts`, `graphql/queries/extensionsQueries.ts` | Modify | Translated line; Turn off question; Remove text for this role; read at once |
| `W:components/chat/ChatSharedFolderOptions.vue`, `stores/fileSharesStore.ts`, `graphql/queries/fileSharesQueries.ts` | Add | The menu's group; read when the menu opens |
| `W:components/chat/ChatWorkspaceMenu.vue` | Modify | Places the group; hides an entry that is already a workspace; search includes it |
| `W:localization/messages/{en,zh-CN}/` | Modify | The app's texts |
| `W:components/settings/NfsGuideCard.vue`, `utils/nfsLauncherCommands.ts`, their specs, the 41 texts per language, `docs/nfs_guide.md` | Remove | — |
| `W:components/settings/NodeManager.vue`, `NodeManagerTabs.vue`, `NodeManager.spec.ts`, `docs/settings.md` | Modify | Tab removed; an unknown `nodeTab` opens Manage, as today |

**D. Extension (`E:`)**

| Path | Change | Responsibility |
| --- | --- | --- |
| `shared-file-system/extension.json`, `server/index.mjs`, `ui/index.html` | Add | As in the Ownership Map; the page writes all sentences |
| `shared-file-system/server/` one-time step and Linux helper | Inside `index.mjs` as texts | The helper is written from it, so its checksum and the program belong to one version |
| `tests/shared-file-system.test.mjs` | Add | With a scripted program, scripted `mount`, two parts joined in memory |
| `README.md` | Modify | The extension, its limits, how to undo the one-time step |

**E. File server (`F:`; repository and module renamed `autobyteus-file-server`)**

| Path | Change | Responsibility |
| --- | --- | --- |
| `cmd/autobyteus-file-server/` | Add | Commands of contract part 6 |
| `internal/folder/` | Move, adapt | From `internal/platform/source*.go`, `volume_*.go`, `internal/config/source_identity.go`; any file system, not only APFS |
| `internal/share/`, `internal/nfs/`, `internal/xdr/`, `internal/door/` | Add | As in the Ownership Map |
| `.github/workflows/release.yml` | Add | Four platforms, SHA256SUMS, macOS signed and notarized; modelled on `autobyteus-network` |
| `packaging/sign-macos.sh` | Keep | — |
| Everything else in `cmd/`, `internal/`, `packaging/`, `scripts/`, `docs/`, `testdata/`, `ci.yml`'s old jobs | Remove | See the removal plan |
| `README.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Rewrite | Short, for the new program |

**F. Documents (AutoByteus)**

`autobyteus-server-ts/docs/modules/extensions.md` (version 5, bridge, the extension's section); `remote_collaboration.md` (the two routes; reference files); `shared_network_workspaces.md` → replaced by `file_shares.md` (what core does, limits; its general workspace and skill parts are kept there); `docs/design/node_access_model.md` (the next free rows, today NAS-94: own node, both routes, works; NAS-95: teammate, agents' computer: refused; NAS-96: phone, owner or none on them: refused as for every `/rest/remote/*`); `GLOSSARY.md`; `RELEASE.md` ("AutoByteus NFS assets" → "AutoByteus file server": released before the extension that pins it); `TESTING.md`'s catalog groups for the new tests.

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `S:file-shares/` | Main-Line Domain | Yes | Low | Four files, one subject |
| `S:remote-collaboration/channel/` | Transport | Yes | Medium: 16 files | One subject. The carrier has two folders: `stream-carrier/`, the node's side and the messages, which others import; `carrier-process/`, a program of its own that is only started. In one folder, that folder and `channel/` would import each other (ARCH-REV-004) |
| `F:internal/*` | One owner each | Yes | Low | — |

## Derived Layering (If Useful)

N/A: the ownership map shows it.

## Legacy Removal Policy (Mandatory)

- **Obsolete paths:** the NFS tool and its guide.
- **Compatibility wrappers kept:** None. `verify` becomes `accept`; every caller changes. Nodes of different versions are not supported together (project rule 9).

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `F: internal/{admin,adminwire,backend,cli,dashboard,docker,service,setup}`, the rest of `platform` and `config` | System file servers, root services and the dashboard are not used | The program, run by the extension |
| `F: packaging/{engine,recovery,releases,release_support}`, `Dockerfile`, `release.py`, `release-lock.json`, `scripts/`, `release-nfs.yml` | They built and installed the tool | `release.yml` |
| NFS Guide (web, texts, document) | DEC-834-06 | The extension's page |
| `shared_network_workspaces.md` | Describes the tool | `file_shares.md` |
| `RELEASE.md` "AutoByteus NFS assets" | The same | "AutoByteus file server" |

The published release v0.2.1 stays. GitHub forwards the old repository name.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| A node without `sharedFiles` in its answer | Mixed versions | Rejected (rule 9) | Clean cut |
| The part working at contract 4 | Older apps | Rejected | Version 5: "Needs a newer AutoByteus" |
| Reading the NFS tool's state | Old setups | Rejected | Nobody uses it |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

**The one step on Linux.** The page shows (one line):

```sh
sudo sh -c 'd=/usr/local/lib/autobyteus-files; install -d -m 755 $d && install -m 600 "$1" $d/setup && echo "$2  $d/setup" | sha256sum -c --quiet - && sh $d/setup "$3"' _ <ctx.dir>/setup.sh <sha256> <user>
```

Root copies the file first and checks the copy, so changing the file does not help. `setup` writes the helper, makes `/Volumes/autobyteus-files` (root's) and `.skills` (the user's), and one checked sudo rule: this user may run this helper. The helper knows `mount <name> <port>` (the token comes by its input, so `sudo`'s log does not get it), `unmount <name>`, `link <name> <folder>`, `unlink <name>` and nothing else. "Ready" means: the helper there has the checksum of the one this version carries. A later version that changes the helper needs the step, and so the password, again; its release says so.

**The one step on a Mac.** `osascript -e 'do shell script "…" with prompt "…" with administrator privileges'` makes the location, owned by the user, mode 555. The part sets 755 only while it adds or removes an entry. Afterwards the user mounts and unmounts by himself.

**Mount options (tested; both are needed as they are):**
- Mac: `vers=3,tcp,port=P,mountport=P,noresvport,locallocks,soft,intr,timeo=100,retrans=2,acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3,nonegnamecache,dumbtimer`, folder mode 555. Folders are remembered for 3 s, files and names that were not found are not (SR-010, evidence 16). Larger read blocks bring nothing (tested).
- Linux: `vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=P,mountport=P,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev`.

**When macOS refuses the folder (SR-013, SR-015; N1-A).** After "Don't Allow", macOS can also block `umount`, the removal of the empty folder (`rmdir`) and the next mount when AutoByteus starts them, and it never asks about those. It does not block them every time, and lets them through again after one to a few minutes, or at once after "allow". Its disk service can always take the folder away (evidence 18, 19).
- On a Mac `unmount(name)` runs `/sbin/umount -f`. If the folder is still mounted then, it runs `/usr/sbin/diskutil unmount force <folder>`. It fails only if the folder is mounted after both. Every caller gets this: Disconnect, Turn off, Remove, quit, a new mount, and the clearing of what a killed node left.
- For a connection that macOS refuses, `release` unmounts first and ends the stream after it. The disk service may ask the file client something, which would else wait up to 5 s for the door; with the stream there it takes 0.2 s (evidence 18). All other cases keep their order. It takes about 5 s when the stream is already gone: the storage computer ended it, or AutoByteus did, which ends an extension's streams before it calls `stop` (Turn off, Update, Remove). Accepted (DEC-834-26, 27).
- The disk service first asks every program that watches disks, and waits 10 s for one that does not answer. Nothing can shorten that; `limits.commandMs` (30 s) covers it. When `stop` returns at `stopMs`, the unmount goes on; a start meanwhile clears what is still mounted.
- **A connection is ended when its folder is unmounted.** `drop` forgets the connection and its record right after `release`. Then it tries to remove the empty folder; an error there is logged and changes nothing else. Who removes it later: `clear` at the next start, `link` when the name is shared from here. A new `mount` uses it as it is. It is locked (mode 555 in a locked location), so nothing can be saved in it. No timer.
- **When both ways to unmount fail,** `drop` takes the connection up again (a new `abort`, `keep`; not for an ended one) and passes the error on. The page says that it did not work, the row shows the true state, and the button can be pressed again.
- **A refused mount is the state `notAllowedHere`.** `mount` marks its error when `mount_nfs` was refused on a Mac ("Operation not permitted"); `keep` then sets `notAllowedHere` instead of `unreachable`, remembers the connection if it is new (as a mounted folder that macOS refuses is remembered), and tries again every `lookAgainMs`. So the user's own Connect ends in the same row, whichever call macOS refuses. One line in the log when this begins, not one for each try. Other local failures stay `unreachable`; none is known from ordinary use.
- **Page:** a row with a record always has its button. New: "Disconnect" stands beside "Connecting…" when `row.used`; not while the user's own first Connect runs.
- `diskutil` joins the extension's host commands, as `umount` is one, so tests can replace it.
- Tests: the stand-in for macOS behaves as macOS does: after the disk service took a folder, it refuses `rmdir` and the next mount until the test lets them through; and the streams end before `stop` is called. With it: Disconnect and Dismiss remove row and record while the folder stays; Connect again shows `notAllowedHere` and goes on by itself when the mount is let through; the same after `stop` and `start`; the next start removes the left folder; both unmounts blocked: an error, the true state again, and a second Disconnect works; the order for a refused connection; `clear` with a blocked `umount`. Page: the button beside "Connecting…".

**A folder on a network drive (SR-013, N1-B).** `Check` refuses it with the code `networkDrive` and the path, before "a whole disk", so that nobody is told to choose a folder on it and is then refused again. It is read from the mount list only, so it never waits for the drive itself. (`Check` follows the path's links before that and can wait there for a drive that does not answer: rare, as before.) On a Mac: the mount is not local. On Linux: its type is `nfs`, `nfs4`, `cifs`, `smb3`, `ceph`, `davfs`, `9p`, `fuse.sshfs`, `fuse.davfs`, `fuse.rclone` or `fuse.glusterfs` (not "no `/dev/` source": ZFS has none and may be shared).
- Page, at the folder's field: "{path} is on a network drive. Choose a folder on a disk of this computer." / “{path} 位于网络磁盘上。请选择这台电脑的磁盘上的文件夹。”
- The place in System Settings is written as macOS 26 writes it: "Files & Folders" (English only).

**The door repeats an answer (SR-010; macOS only).** With files not remembered, macOS sends GETATTR at every read of a program. A 200 MB file read 8 KB at a time then takes 111 s (3 s before), with `cat` 56 s. So the door answers that question itself when the storage computer answered the same one at most 50 ms ago (then 4.5 s and 3.5 s).
- Only GETATTR, only a successful answer, and only for the same call by the same account: the key is the call's bytes after its number, so the account check stays with the storage computer.
- A call that may change something (every NFS call except NULL, GETATTR, LOOKUP, ACCESS, READLINK, READ, READDIR, READDIRPLUS, FSSTAT, FSINFO, PATHCONF) empties the memory when it is sent. An answer is kept only if no such call was without an answer when its question was sent, and none was sent since. Else the Mac would take back its own save: the storage computer works on up to 64 calls at once, so an answer from before a save can arrive after the save's answer (AR-015).
- The 50 ms count from the answer's arrival. The memory is bounded and lives in the door only; nothing is written.
- `door.New` takes the duration; the command passes 50 ms on macOS and 0 on Linux, which asks only at an open and needs none. The rule gets its own file in `internal/door`. `probes/mac-cache-options/door-answers.patch` is the tested prototype, not product code (it reads a duration from the environment, which the product does not).
- Tests: the same question twice within the time goes over the stream once, and after it twice; a change between, a change still without an answer, another account and a failed answer each go over the stream; an answer that a save's answer has overtaken is not repeated; with 0 nothing is repeated.

**File server rules (each from a failure or a test of the prototype):**
- A create that names no size never empties a file that is there. One that names a size sets it, unless the file is read-only: then it is refused (current Linux saves over a file with this one call). An exclusive create is truly exclusive.
- A create that names no size, for a file that is there and not empty, is answered once with "look again": `NFS3ERR_STALE` to Linux, `NFS3ERR_EXIST` to macOS. The client believed that the name was new. It now looks, finds the file, and empties it for a save or keeps it for an append. Without this, a shorter save keeps the end of the other computer's text (Linux 6.8 at any time, macOS within 3 s). The same create within 10 s gets the file: current Linux sends it again without looking. "The same" means the same opening, folder, name and file number: a file that was deleted and made again under that name is a new one, and the client is told to look again (ARCH-REV-006, S-1). The marks are kept in memory only and forgotten after 10 s (evidence 14).
- A name-changing call that comes twice gets its first answer (by token and call number).
- A handle is at most 64 bytes and signed. It carries the file's number, its birth time and hashes of its path. A disk whose numbers do not last (exFAT, FAT, any not on the list) gets numbers of our own, never used twice.
- Only the account of the opening, and root, may call; files appear as that account's. Links and paths never leave the folder (`os.Root`).
- The owner may write a file it made read-only while it is still open (git does).
- A pulled disk: every call gets an I/O error. The folder is opened again only when the same volume is back.
- No lock is held during a disk operation of another file.

| Topic | Good | Avoided |
| --- | --- | --- |
| A skill in a shared workspace | `<ws>/.claude/skills/review` → `/Volumes/autobyteus-files/.skills/3f…` → `/Users/a/.autobyteus/…/review` | `<ws>/.claude/skills/review` → `/Users/a/…`, broken on every other computer |
| Is it mounted | `mount` list on a Mac, `/proc/self/mountinfo` on Linux | `stat` on the folder: waits when the storage is gone |

**The workspace's skill entry, rule by rule:** 

| Found at the entry | What it is | Done |
| --- | --- | --- |
| Nothing | — | Make it |
| A link with this text | Ours, made on any computer | Fine |
| A broken link with another text | An ordinary link of another computer, left by a crash | Replace it |
| A link with an absolute text that ends at the wanted skill | An ordinary link of this computer: a crash left it, or a run made it before the folder was shared | Replace it in one step (rename). It ends at the same skill, so a running agent sees no difference |
| A link with a relative text that ends at the wanted skill | The project's own link; it means the same on every computer | Leave it, hold nothing |
| Anything else | The project's own | Today's collision rule |

Links in `.skills`: one that no run holds is ours and is replaced. A run that ends removes only its link there, and only when no other held path uses it; never the entry while the folder is shared.

**Off is not an end.** The folder is still in core's list, so an agent that starts there meanwhile gets the shared entry and its link in `.skills`, which is there also when the extension is off. At Turn on nothing has to move.

**When sharing begins with agents running (DS-012):** for each held link of a workspace now in the share: make its link in `.skills`, note the hold, replace the entry by the shared text. A link still being made is settled when it is ready; a run enters its link in the registry before it asks `FileShares`, so none is missed in between. **When it ends** (Stop sharing, or the extension is removed): for each held link in `.skills` whose workspace is reached outside a share now: replace the entry by the ordinary link, drop the hold; from then on today's release rule. A link whose workspace path is gone with the share is only released. An entry that no run holds stays in the folder as a broken link; the next run there replaces it (today's rule for broken links).

**When a start is refused (DS-013), the sentence in the chat:** `{name}` is the share, `{computer}` the storage computer.

| State | Sentence |
| --- | --- |
| `connecting`, `starting`, after 10 s | “{name}” on {computer} isn’t connected yet. Try again in a moment. |
| `unreachable` | “{name}” on {computer} can’t be reached. Check that it is on and connected, then try again. |
| `off` | Shared File System is off on {computer}. Turn it on there to use “{name}”, then try again. |
| Off on this computer | Shared File System is off on this computer. Turn it on to use “{name}”, then try again. |
| It is being updated, after 10 s | Shared File System is being updated on this computer. Try again in a moment. |
| It gives no answer | Shared File System doesn’t work on this computer, so “{name}” can’t be used. See Settings → Extensions. |
| `diskAway` | The disk of “{name}” isn’t connected to {computer}. Connect it, then try again. |
| `notAllowedThere` | {computer} isn’t allowed to use the disk of “{name}”. Open Shared File System there to allow it, then try again. |
| `notAllowedHere` | This computer isn’t allowed to use “{name}”. Open Shared File System to allow it, then try again. |
| `ended` | “{name}” is no longer shared by {computer}. |
| Own share: `diskAway`, `notAllowed` | As above, with “this computer” |
| Own share: `folderGone` | The folder of “{name}” isn’t there any more. Put it back, then try again. |

## Change / Refactor Sequence

1. **First, the open premises:** the door in Go against the Mac and Linux clients (N-4); the carrier in its product form, from the packaged desktop app and through the network provider's relay (N-8), with the blocking calls of evidence 13 as the test; two computers' skills with one real agent program (N-5); the same agent while the storage goes away and returns, and Codex too (N-9). A failure here comes back to the design.
2. File server repository: new packages with tests, then remove the old tool.
3. Server A: moves (`ExtensionCalls`, parsers) without behaviour change; then channel and contract 5.
4. Extension part and page, against a development build of the program (developer override, as the other extensions).
5. Server B: file shares, the start of agents in a share, agents after a restart, files by reference, skills.
6. Web C, with the NFS Guide removed.
7. Documents. End-to-end on the virtual machines, and the macOS question with a signed app (N-1).
8. **Releases, part of this ticket (REQ-012, the founder's yes of 2026-12-24, DEC-834-24):** AutoByteus beta → N-1 with its signed app → file server `v0.3.0` (repository renamed) → `PROGRAM_SHA256` filled → extension package → catalog.

No persisted-data migration.

## Key Tradeoffs

- **NFS version 3 over a private local port, not FUSE:** no kernel extension and nothing to install on either system. The price: NFS's own habits, which the door and server handle.
- **One more process per node, only where the extension is used** (about 50 MB of memory): without it a node that uses a shared folder stops itself (evidence 13). It also takes the work of a big copy off the node's main thread.
- **The carrier is ours and in Node, not in the Go program:** route, relay, signature and encryption stay once, in core, for every later extension; the program stays a file server.
- **Folders remembered for 3 s, files asked again (SR-010):** a program that opens a file gets what is there now, on Mac and Linux. A folder's list may lag up to about 3 s. The price on a Mac: writing many small files takes about 1.4 to 1.9 times as long, with `cp` about 3 times (DEC-834-23, evidence 17). Tested instead: files remembered for 3 s (edits lose another computer's change), for 1 s (still refuses commits), nothing remembered (git 3 to 11 times slower) (evidence 15, 16).
- **50 ms in the door:** keeps big files fast. 20 ms does too on a near network; 50 ms leaves room for a slower one. After another computer's save, in that moment a program can read the old text, or the new one cut off; a moment later it reads the right one (DEC-834-21, AR-016). Reading so does not change the file; an edit saved from it does.
- **A second of data at a power cut or a pulled disk** (DEC-834-10).

## Risks

| Risk | Limit |
| --- | --- |
| Our own file server has a fault that harms files | Small, no outside code; the prototype's failures are its first tests; checksums in every end-to-end test; two and three computers; a long random test of operations compared with a local folder |
| macOS asks at another time, or needs a restart (N-1) | Checked before any release; two sentences depend on it |
| The 38 s run (N-6) | 50 repeats with the built program; a repeat that exceeds 15 s blocks the release |
| The sudo rule stays after Remove | It can only mount from this computer, without setuid or devices. The README says how to undo it |
| Another program of the same user can use the helper or change AutoByteus itself | It already has that user's rights; it gains no root |
| Long distance: git and small files are slow | Said on the page |

**Known limits, for the documents** (texts below): the last second of saves; two computers in one file; letter case. **Also:** the app's file list does not show another computer's change by itself; macOS makes `._` files; SQLite's WAL mode is not available; a disk that is shared cannot be ejected until sharing stops; a program inside the folder when AutoByteus crashes can wait up to a minute on Linux; locks between computers only by lock files; a run that was working on a connected computer while the extension there was turned off, updated or disconnected keeps the old, dead folder: stop it and write to it again (Update shows no warning, so the extension's README and its section in `extensions.md` say it where they describe Update); a terminal is not checked at its start, one opened before the folder is there must be opened again.

**Three limits, as the documents say them (SR-009, SR-010).** They go into the file server's `README.md` ("Limits", where they replace the line on 3 seconds), `autobyteus-server-ts/docs/modules/file_shares.md` ("Known limits") and the extensions repository's `README.md` (section "Shared File System", which has no limits today). The wording may be fitted to each place, not the content. No screen changes.

- A save is on the shared disk within a second. If the storage computer loses power, or the disk is pulled out without ejecting it, saves of the last second can be lost. Before you pull out the disk, stop sharing and eject it.
- A program gets the current text when it opens a file. When two computers change the same file at the same time, the last save wins, as with two programs on one computer. The list of a folder can show another computer's change up to about 3 seconds late.
- Letter case follows the shared disk. On a Mac's usual disk `Readme.txt` and `README.txt` are one file, also when a Linux computer makes them: the second save replaces the first.

## Design Walk (Mandatory)

Repeated for SR-005. The rows marked AR come from the review. My walks had missed them for two reasons: my tests did all file work outside the node, and I walked each use case with everything else running, not next to a restart or an update.

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Fixed | A new folder made at every start would hide a deleted one: `--make` only at Share; `folderGone` (DEC-834-19) |
| UC-001 refusals | Pass | Name and folder reasons come together; Share checks again after `checkFolder` |
| UC-002 | Fixed | The token was readable on a plain network: the opening moved inside TLS |
| UC-002, name in use | Pass | Own share and connections are checked before the step |
| UC-003, storage computer | Pass | The link gives the same path; workspace paths are kept as given (C-13) |
| UC-003, the node starts an agent there (AR-001) | Fixed | The node waited for an answer only itself could carry: the carrier (D-8) |
| UC-003, two computers use each other's folder at once | Pass | Both ends are carried outside the main thread; measured |
| UC-004, storage lost while the node itself calls | Pass, limited | At most one wait of 5 s, about 12 s when frozen; FU-834-02 |
| UC-003, an agent on a Mac edits a file that another computer changed a moment ago (AR-014) | Fixed | The Mac remembered the file for 3 s, so the edit started from the old text and removed the other's change. Files are asked again at each open; the door repeats an answer for 50 ms. My walks had taken the 3 s as a delay, and never asked what a program does with the old text |
| UC-004, the carrier dies | Pass | `ended`, the loop opens again; the door holds meanwhile |
| UC-004, an agent is started while the storage is away (REQ-011, AR-010) | Fixed | It would have waited or started in the empty folder: DS-013 |
| UC-004, a running agent while the storage is away and after it (REQ-011) | Pass, to prove | The mount stays, so its working folder is the same after the return; its tools get errors, shown in their cards. The real programs are checked first (N-9) |
| UC-006, restart of the connected computer with an agent in the share (AR-010) | Fixed | The list says "in a share" before the extension has started; the run waits; the mount is there; it starts and sees its files |
| UC-006, the same on the storage computer | Fixed | Its path is a link made again at the start: `ok` only after it, so the same wait |
| UC-006, the storage stays away for a day; he stops one waiting agent and writes to another | Pass | The stopped one is left out by its own guard. The other gets the sentence; its reminder stays for the message that arrives |
| UC-003, an ordinary folder while the extension updates or is broken (AR-009) | Fixed | `shareOf` never asks the extension |
| UC-005, 008, Turn off, a new agent there, Turn on (AR-004) | Fixed | Off is not an end: the agent gets the shared entry from the start |
| UC-005, Remove with an agent running in the own folder | Pass | The list is emptied, the links become ordinary |
| UC-002, 004, who asks when (AR-005) | Fixed | DS-011 |
| UC-004, folder gone, on the others (AR-006) | Fixed | Answer table of part 4: shown as "No longer shared", comes back by itself |
| UC-004, each row of the screens | Pass | State order in the overlap check |
| UC-005, Stop while the other computer is away | Pass | It learns `noShare` when it is back |
| UC-005, Off within 5 s | Pass | Forced unmount in parallel; 0.03 s each measured |
| UC-006, crash | Pass | Programs end with their stdin; leftovers from the kernel's list |
| UC-005 on a Mac after "Don't Allow", with every call macOS refuses there: unmount, remove the empty folder, mount again (CR-012, CR-013) | Fixed | The connection was forgotten only after the removal, which macOS refuses: SR-015. Tried in the signed app from Connect to the next start |
| UC-006, storage away at start | Pass | The door starts and the folder is mounted when the first stream is there; until then `unreachable` and locked |
| UC-006, asked right after a restart (AR-003) | Fixed | Records are read by whichever call comes first; `starting` keeps the connection |
| UC-007, to a teammate (AR-002) | Fixed | Not asked, not told; copies as today. From a teammate: refused |
| UC-007, a path that leads out of the share (AR-002) | Fixed | `FileShares.localPath` |
| UC-007 | Fixed | A file just written may not be visible there for 3 s: the receiver looks for up to 5 s, and compares the size |
| UC-007, file outside the sender's workspace | Pass | RF-3 comes first, unchanged |
| UC-008 | Fixed | A leftover link in `.skills` after a crash would count as "workspace-owned": those links are ours |
| UC-008, Share while an agent works there; a second agent; the first ends; another computer connects (AR-004) | Fixed | Links move before Share answers; the first run's release removes only its hold; the entry stays |
| UC-008, Stop sharing while an agent works there | Fixed | Ordinary links again; released as today |
| UC-008, Turn off with a run that stays | Pass | The held link in `.skills` stays; a new run joins the same registry entry |
| UC-009 | Pass | `nodeTab=nfsGuide` falls to Manage |
| UC-010, 011 | Pass | Copies: same calls, plus an empty `sharedFiles`. Parts of version 1 to 4 get no new field |
| Unpair while connected | Pass | The gate's registry ends the stream in the carrier; the opener finds the peer gone: `ended` |
| Overlap check settled | Pass | Pass 3 found nothing |
| Every dependency has a step | Pass | — |
| Inventory covers the area, removals have replacements | Pass | — |

## Guidance For Implementation

- **Reproduction to start from:** `probes/channel/vm-tests/` and `probes/linux-helper/test-one-time-step.sh`, as the list of what must pass. Do not copy the prototype's code: it has one global lock and no tests.
- **Tests:** Go tests speak the protocol without mounting. Extension tests use scripted programs. Channel tests use two real nodes in two processes and block both main threads while bytes flow (`probes/carrier/local-test.mjs` shows how, without a mount). Mounting is tested only in the virtual machines kept in `~/.cache/mac-vm-834`; nothing is mounted on the founder's computer.
- **The carrier** ends quietly when its channel to the node closes (the prototype threw EPIPE there). A connection that breaks while it is handed over must not be left open in the node.
- **Never in a log:** tokens, the secret, file names of the user's files.
- **AC-022** is read from the page, not from the log: a real agent, its storage computer stopped, a second agent refused, the storage back. Real provider keys only by the repository's test vault rules.
- **The folder of the program's sockets** is made for this user only (0700), because the share program trusts the account named in the first line.
- **Bounded steps:** end-to-end runs in small parts, one heavy job at a time.
