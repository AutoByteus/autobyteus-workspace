# Investigation Notes — autobyteus-834: the Shared File System extension

## Investigation Meta

- **Package:** `autobyteus-834-shared-file-system`. Project Task autobyteus-834 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`) from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), 2026-12-14. Merges autobyteus-270.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system`, branch `codex/autobyteus-834-shared-file-system`. Finalization target: `origin/personal`. Base now: `0b243f0d3e` (2026-12-23; before it `2102e534b9`, `4f85e08da4`, `08e2a74b86`; the branch has no commits of its own). Other repositories (the NFS tool, the extensions repository) get their own worktrees when changed.
- **Authorities read (2026-12-14):** the updated `SKILL.md`; `references/requirements-engineering.md`; `references/ticket-scope.md`; `templates/requirements-doc-template.md`.
- **Authorities read for the design (2026-12-22, in full):** `references/design-principles.md`, `references/requirements-engineering.md`, `references/ticket-scope.md`, `templates/design-spec-template.md`; the project's `DESIGN.md`; the extensions repository's `DESIGN.md`. Outlines, and the sections that apply, of `TESTING.md` and `RELEASE.md`; `docs/design-cases.md` (cases to 61); `GLOSSARY.md` (Node, Peer, Extensions, "Shared folders list").
- **Status:** complete for the design. What stays unproven is listed at the end.

## The Request (the founder, 2026-12-14, voice; read for meaning)

> "…another Mac … has a really big disk … buy some hard disk … plug [it] onto a Linux machine and then we can even use that machine as a shared storage … after user installed this shared extension on different nodes … make that node … a storage server … specify which folder they want … configure it in extension UI … when they start as a server … the other node … take advantage of the disk provided by the other … maybe the shared file system source code should be updated as well."

**Limits from the Task:**
- design first; the founder approves the experience and the design;
- one chosen folder only; never a whole disk, credentials or key files;
- trusted private network only, never public;
- proofs on isolated test setups;
- ask before touching his machines or disks; never format;
- no installs on his machines and no administrator password seen by any worker;
- no release or catalog change without his word.

## What exists (sources read 2026-12-14)

| Source | Finding |
| --- | --- |
| `tickets/done/autobyteus-516-extensions/staged-plan.md`, "Stage 3" | The plan: a PoC with the AutoByteus NFS tool, then an extension showing the role (server / client / none), the share, its health and the mounted folder. Known limits: every NFS command except `version` asks for the administrator, `status` included; hard mounts stall agent and app work while storage is lost; the file server is a single point of failure; the Mac path is NFSv3 with local-only locks; the computer's own NFS client cannot use the userspace Private Network (unproven). The founder (11-24): "design now, implement later". |
| `/Users/normy/autobyteus_org/autobyteus-nfs` (v0.2.1, `main` @ `6fe01d6`), README | Shares one chosen folder. Storage: macOS 26+ (Apple nfsd, NFSv3/TCP), Ubuntu 24.04 (Ganesha NFSv4.1), or Docker on Linux. Clients: native Mac/Linux mounts at `/Volumes/autobyteus-shared` by default. Setup and nearly every command need administrator approval (a terminal prompt). "Shared-filesystem/physical and user testing remains **deferred**, not passed." No Windows. Docker Desktop on Mac cannot be the storage. |
| autobyteus-270 (board-parked line 64) | Nodes "see the same file system … agents feel they work on the same machine": the same path on every node; a default workspace; delegation by reference when a declared shared folder exists, else a copy; one declared folder for safety; messages are the control channel, files the data channel. |
| `tickets/done/cross-node-file-transfer-587/requirements-doc.md` | Delegation with files already copies them over the authenticated peer connection; shared storage was left to 270. |

## What "use the folder from another node" must mean (first reading)

- The founder's goal is capacity and a common place: work on node B uses A's big disk. On B the users are its agents (Claude Code, Codex and the AutoByteus runtime), which read and write **real local paths**, plus the user through the app.
- So the folder must appear on B as an ordinary folder: an OS-level mount, not an AutoByteus-only file API. CLI runtimes cannot use an app API.
- Copying or sync does not give "the disk of the other": it fills B's disk. Rejected as the main way; it stays the fallback for nodes that share nothing (587).

## Candidate approaches (to prove before recommending)

1. **Build on the AutoByteus NFS tool** (kernel NFS server and client): the administrator password on both sides for setup and status; a Mac storage needs Apple nfsd; Linux needs Ganesha; hard-mount stalls; field testing deferred; the userspace Private Network is not usable by the OS NFS client.
2. **AutoByteus serves the folder itself, in user space, and clients mount it without the administrator:**
   - the storage node runs a userspace file server, bound to loopback only;
   - the client's AutoByteus forwards a local port through the **existing authenticated node-to-node connection** (works over a LAN, Your VPN, or Tailscale's relay alike);
   - the client OS mounts `127.0.0.1:<port>` as an ordinary user.

   Premises to prove:
   - P1: macOS lets a normal user NFS-mount onto a folder the user owns, with no administrator (the way FUSE-T works);
   - P2: a userspace NFS server can serve the folder (for example `go-nfs`, NFSv3 on one port);
   - P3: a Linux client without root, via FUSE (`fusermount3` is setuid on most distributions) or a one-time administrator step;
   - P4: NFS through the forward over the peer connection, with acceptable speed;
   - P5: soft mounts with timeouts, so a lost storage computer returns errors instead of hanging a run.
3. **SMB / WebDAV with the OS's own servers or clients:** SMB needs the administrator to turn on File Sharing or Samba; a Linux CIFS mount needs root. The WebDAV mount is user-level on a Mac but slow and lock-poor, and davfs2 on Linux needs root. Kept as fallbacks only.

## Runtime, Probe, Or Reproduction Findings

(The probes follow.)

### Probe: a userspace NFS server mounted without the administrator (P1, P2, P5), 2026-12-14

- **Where:** GitHub-hosted `macos-15` and `ubuntu-24.04` runners, runs `49213029135` (round 1), `49213233801` (round 2), and round 3. The throwaway branch `probe/834-userspace-nfs` is deleted; the code is in `probes/userspace-nfs/` (`main.go`, `run.sh`, the workflow); the outputs are `evidence/01…03-userspace-nfs-probe-run*.txt`.
- **Setup:**
  - Server: `go-nfs` (NFSv3, MOUNT and NFS on one TCP port), serving a temporary folder, listening on `127.0.0.1` only. From round 2 its filesystem also implements chmod/chtimes/chown. From round 3 it has an "owner override": a write open of a read-only file the server user owns is allowed, like kernel NFS servers.
  - Client: the OS's own NFS client, mounting `127.0.0.1:/` onto a folder in the user's home, with `vers=3,tcp,port=…,mountport=…,noresvport,nolocks,soft,timeo=10,retrans=2`.

| # | Check | macOS 15 (user `runner`, uid 501) | Ubuntu 24.04 (user `runner`, uid 1001) |
| --- | --- | --- | --- |
| M1 | mount as the ordinary user, no sudo | **works**: `mounted by runner` | **refused**: "must be superuser to use mount"; with sudo once it works |
| F1–F3 | read, write, mkdir, rename, delete | works | works |
| F4 | `git init`, commit, a second commit, `status` | round 1: refused (no SETATTR); round 2: refused (writing git's read-only object files); **round 3: works** (`9a07aa7 c`, 0 dirty) | round 3: **works** (`545a015 c`, 0 dirty) |
| F4b | `O_EXCL` create (git's `index.lock`) | first create ok, second refused "File exists" (the client falls back from EXCLUSIVE) | same |
| F4c | chmod 755, set mtime | works (from round 2) | works |
| F5 | 1000 small files (loopback) | 0.86–1.56 s | 0.24–0.63 s |
| F6 | a 50 MB file (loopback) | 0.3–0.44 s | about 0.16 s |
| L1 | the server is killed; a read | **error after 1–6 s** ("Operation timed out"), no hang | **error after 3 s** (I/O error), no hang |
| L2 | unmount as the ordinary user | works | refused (root mounted it) |

- **Conclusions:**
  - P1 is proven for macOS: an ordinary user NFS-mounts onto a folder the user owns, with no administrator.
  - P2 is proven: a userspace server can serve the folder well enough for ordinary file work and git, but needs care. `go-nfs` alone failed git twice; SETATTR and the owner override had to be added.
  - P5 is proven: a soft mount returns an error within seconds when the storage is lost.
  - P3 Linux client: the kernel client needs the administrator once (mount), or a FUSE client (unproven).
  - P4, the forward through the peer connection, is **not yet proven**. Over a long distance every NFS call pays the round trip, so many small files will be slow (a known limit of remote file systems).

## 2026-12-14 — The founder's decisions

- I presented the probe results and asked three questions:
  1. AutoByteus serves the folder itself, instead of the NFS tool;
  2. only your own nodes may use a share in the first version;
  3. computers: storage on Mac/Linux running directly (not Docker); clients on Mac (no password) and Linux (the administrator once); no Windows.
- He answered: "Yeah then we can build the UI in the extension itself right that's much either it's more like just other extensions we have like quite a few extensions now."
- Recorded as **yes to 1–3**, plus a direction: **the UI lives in the extension's own page**, like the other extensions (Voice Input, Tailscale, Your VPN). Core changes only where the extension cannot work without them.

- 2026-12-14, the founder: the administrator password is acceptable ("want you to need to administrator password that's fine because user want to use it these need do a certain things"). Recorded as DEC-834-05: one administrator step per computer at setup, giving the same path on every node (`/Volumes/autobyteus-shared/<name>`).
- 2026-12-14: Product Design Requested. The brief `product-design-request.md` was delegated to `/product_team`: team run `product_team_acf7fc679ae848bbb3e4a3b08e3dd370`, coordinator `product_ui_ux_designer_eaf209ab911a4fada0c0a54958e00347`. It is filed under 834, the newest open Task (219 and 721 are older).

### Probe: NFS through a relay standing in for the node-to-node connection (P4; reconnection), 2026-12-15

- **Where:** GitHub runners, runs `49554591890`, `49557864226` and `49560096215` (rounds 1–3). The macOS legs were often cancelled for runner capacity. Branch `probe/834-tunnel` (throwaway).
- **Setup:** `relay.mjs` (Node, a TCP relay with an added delay per chunk, standing in for the client node's private door → the node-to-node link → the storage node's loopback file server); the same `go-nfs` server; from round 2, **stable file handles** (a hash of the path, remembered in a file).
- **Evidence:** `evidence/04…06-relay-probe-*.txt`.

| # | Check | Linux (ubuntu-24.04) | macOS 15 |
| --- | --- | --- | --- |
| A | through the relay, no delay: 100 files / git / 5 MB | 0.05–0.08 s / ok (round 1) / 0.07–0.11 s | 0.09 s / ok / 0.03 s |
| B | ~100 ms round trip: 100 files / git init+commit / git status / 5 MB | 30.5 s / 33–49 s / 2.8–4.9 s / 0.6 s | 34.7–36.2 s / 70–73 s / 5.1–5.6 s / 1.3 s |
| B2 | the same with `actimeo=30` | no gain | no gain |
| C | the link drops 10 s, then returns, same mount | an error after 3 s; **works again by itself**, also 30 s later | an error after 1 s; **still "timed out" after the link returned** (round 2): the Mac client does not recover by itself; reattach unproven (macOS legs cancelled) |
| D | the file server restarts, the mount stays | round 1 (random handles): "Stale file handle"; **rounds 2–3 (stable handles): works** | not reached (after C) |
| G | git commit with path-hash handles | **fails** in rounds 2–3 ("no commits yet"): git writes a temp file and renames it, and a path-hash handle does not follow a rename | ok in round 2 |

**Conclusions:**
- **P4: the transport through a relay works.** Locally it is as fast as direct.
- **Distance is the binding limit.** At about 100 ms round trip, small-file and git work is about 300–700× slower (30–70 s for what takes 0.1 s at home); large files are fine. Caching options do not help (NFSv3 makes a round trip per file operation).
- **Reconnection:** Linux recovers by itself. The Mac needs the extension to reattach (force unmount + mount, user-level); that path is unproven.
- **Server restarts:** they need stable file handles that **survive renames**: inode-based handles kept up to date by the server on rename, not path hashes. The path-hash version broke git on Linux. That is an engineering requirement for the file server, not a blocker.

**Round 3 on macOS** (the rerun of run `49560096215`, `evidence/07-relay-probe-run3-macos.txt`):
- A: git works through the relay (`ae8fb54`).
- B: 100 files 34.9 s; git 72.4 s (at about 100 ms round trip).
- C: right after the link returned, reads still failed; **30 s later the same mount worked by itself**. The extension's reattach (force unmount + mount, as the user) also works: 0.1 s, then reads succeed.
- D: with stable handles, the mount survived the file server's restart.

**Final for P4/P5:**
- The transport through a relay works on both systems.
- Both recover by themselves after a lost link: Linux at once, the Mac within about 30 s. A user-level reattach works on the Mac.
- File handles must be stable and follow renames (inode-based; an engineering requirement).
- Distance is the binding limit (above).
- The throwaway branch `probe/834-tunnel` is deleted; the code is kept in `probes/relay/`.

## 2026-12-16 — The founder's case walked against the screens

- He asked: "did you actually review your design based on your solution or your understanding?" His case: his other Mac with 4 TB is the storage; it shares a folder; his other computers configure the extension; the agents just use the shared folder.
- Walked step by step against the Product screens (`design/shared-file-system-834`). Two gaps were sent to the Product Team:
  - G1: nothing tells the user the storage Mac must stay awake with AutoByteus open;
  - G2: the first-time empty state ("None of your nodes shares a folder yet.") does not say what to do, including adding the storage computer under Nodes first.
- The technical design is not written yet (it waits for his approval of the screens). It will be walked use case by use case before the architecture review.

## 2026-12-22 — Worktree synchronized with `origin/personal` (requested by the PM)

- Fast-forward from `2102e534b9` to `4f85e08da4` (1,991 commits). The branch had no commits of its own, so there was nothing to merge and no conflict. The base in "Investigation Meta" is now `4f85e08da4`.
- The 17 untracked ticket files were unchanged by it (SHA-256 before and after); a copy is in `/Users/normy/autobyteus_org/autobyteus-delivery-records/autobyteus-834-presync-20261222/`. The tracked tree equals `origin/personal`. No build or test was run: this ticket has no code yet.
- **To re-read before the technical design**, because they changed since 2026-12-14: `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/extensions.md`, and the peer connection code (`src/remote-collaboration/channel/peer-client.ts`, `peer-gateway.ts`, `pairing/peer-pairing.ts`), which the file transport would build on.
- **Still open:** the founder's own yes to the Shared File System screens and the five questions. His approval to restart the team is not that yes.

## Hands-on review of the Product Team's screens (2026-12-22)

Asked for by the founder: is the UI logical and clean? Clicked through with Playwright against the design branch
`design/shared-file-system-834` @ `a11a717a`, preview `127.0.0.1:4834`. This replaces the 2026-12-14 "consistent"
verdict, which was given from the description, some page text and two screenshots only.
Scripts and screenshots: `/Users/normy/.cache/sfs834-review/`.

**Works when clicked:** share on a Mac and on Linux (terminal step, page continues by itself), refusals with reasons,
password window and its Cancel, connect, disconnect, stop, not reachable, nearly full, two shares, first time, Docker
not available, Remove dialog, workspace menu on the connected computer, phone width, zh-CN page.

| # | Finding | Evidence | Kind |
| --- | --- | --- | --- |
| R1 | Mac disk button fills in `//`, which is refused | `a3-chip.png`; page: `${b.dataset.disk}/` | defect |
| R2 | No Mac with an external disk; `/Volumes/BigDisk/shared` is refused in the simulation | world: Macs have only `/` | missing case (the founder's own) |
| R3 | No state for the shared disk being unplugged or not mounted. "New folder: made when you share" must never create it on the system disk | page source, states list | missing case |
| R4 | Off then On: the page stays on "shared-file-system is turned off on this node." while the card says Connected (watched 6 s; the page has replaced its own root, so it cannot redraw) | `n-off-on.png` | defect |
| R5 | Off gives no warning that agents get errors (Remove does), shows a red raw id, and the chat menu still lists the share | `m-off.png`, `m-off-chat.png` | logic |
| R6 | The storage computer's own chat menu does not list its own share, against the reason for Q1 | `m-storage.png` | logic |
| R7 | When the storage computer stops sharing, the share vanishes on the others without a word | clicked | logic |
| R8 | Folder must be typed; no Browse. The desktop app has `pickFolderPath` (native dialog); the extension page bridge has no call for it, so it needs a small bridge addition and works only for the computer's own window | `composables/useNativeFolderDialog`, `extensions.md` section 5 | improvement |
| R9 | "One step first on Embedded Node": the baseline's node name; "this Mac" is clearer | `c2-step.png` | wording |
| R10 | Copy path and Copy say "Copied" even when copying failed (clipboard absent in the preview's frame) | `k.mjs` | defect |
| R11 | Card line contradicts the row for up to 4 s after connecting; says the same as the row when unreachable; English in zh-CN (their F3) | `d-unreachable.png`, `n-zh-connected.png` | cleanliness |

Share names allow only lowercase letters, digits, `-` and `_`: kept (safe for agents); "Big Disk" becomes e.g. `big-disk`.

**For the technical design:** the Linux step runs `sudo sh` on a script in the user's own folder, which an agent could
have changed before the owner runs it as administrator. The design must avoid that.

**Not tested:** Windows (my seed left it installed, so the result says nothing); the real copy in the product's frame;
macOS privacy prompts for removable disks or network folders; anything on the founder's own computers.

**Baseline update (2026-12-22, asked for by the founder).** The design branch was 121 commits behind origin/personal of
the web design project. The Product Team merged it: commit 0354240e, 0 behind. I repeated the click-through on it. The
journeys work through the founder's link at 1440 and 390 px. R1, R4, R5 (the menu still lists the share) and R6 were
reproduced unchanged; the other findings were not fixed either, because the list has not been sent yet.
Q4 (4-second refresh of the Extensions list) is, per the Product Team, already in the accepted baseline (task 853).
R12: at 390 px a folder path can break inside a word (found by the Product Team).
Open: an emulated tap on Connect inside the extension page did nothing. The Product Team saw the same in the baseline
Voice Input page. No real phone has confirmed or ruled it out.

**Founder's decisions on the screens (2026-12-22).** His request: the share fields are on the page directly, not behind a
"Share a folder" button. Headings agreed with him: "Shared from other computers" and "Shared from this computer". He agreed
to send these with the findings: product-design-review-1.md. This is not yet his approval of the screens or of Q1-Q5.

**To prove before building (raised by the founder, 2026-12-22):** several computers connected to one storage computer and
working in the folder at the same time. The probes so far used one client at a time. His use: a machine with many drives,
combined into one volume by the operating system, one folder shared to all his other computers.

**Round 1 checked by me (2026-12-22), design commit 89649896, through the founder's link.** Clicked: A1-A3, B1-B8, C1 (the
folder window opens), C2, C3 and Windows. All as asked; no page errors, no sideways scrolling at 390 px. C4, C5 and
C6 rest on the Product Team's own checks. Copy works with clipboard permission and says "Not copied" without it.
For my design: their DC-005 to DC-009 (extension contract additions).
Open for the founder: his yes to the screens with Q1, Q2, Q3, Q5; and the heading in another computer's window
("Shared from linux-box" is the Product Team's proposal, and mine).
Scripts: r2.mjs, c2.mjs; screenshots r2-*.png in /Users/normy/.cache/sfs834-review/.

**Founder's decision (2026-12-22):** in the share form, Name comes before Folder. Sent to the Product Team. He has not
yet said yes to the screens as a whole or to the heading in another computer's window.

**My decisions after the founder asked for my suggestion (goal: the page stays clean), 2026-12-22, sent to the Product
Team:** the computer's name in the heading in another computer's window; the password said once (card description); one
short note at the foot; "computers" instead of a mix with "nodes"; a shorter description. His yes to the screens is open.

**Founder's approval rule for the screens (2026-12-22):** he asked me to review the logic, the UI's consistency and what must
be refactored myself, and to give feedback if needed; "if you find No problem, then it's automatically approved from my
side as well". It covers the screens (with Q1, Q2, Q3, Q5 as listed to him), not the technical design or building.

## The screens checked against the product and the code (2026-12-22, worktree at `e19bc82c07`)

Asked for by the founder (see his approval rule above). Result: four gaps, sent as `product-design-review-2.md`, so the
screens are **not approved yet**.

| # | Fact | Source |
| --- | --- | --- |
| K1 | `~/AutoByteus-Shared` exists since 808 and agents call it `autobyteus-shared`; the share path is renamed to `/Volumes/autobyteus-files/<name>` (it replaces the path in DEC-834-05; the decision itself, one step and the same path everywhere, stands) | `GLOSSARY.md`, `src/computers/computer-folders.ts`, `computer-tool-contract.ts` |
| K2 | Only paired nodes can be asked. A peer is `own` or `teammate`, so "own nodes only" is answerable today; a node that is only listed is not a peer | `GLOSSARY.md` (Peer), `docs/modules/remote_collaboration.md` |
| K3 | macOS asks before an app uses a removable disk, only at the first file access; no way to ask earlier. Behaviour of the agents' own programs on a network folder is not tested | Apple developer forum threads 686498, 763956; not tested by me |
| K4 | The page can only show "doesn't answer" for a failed action | design page, `showOff` |
| K5 | An extension's server part "registers no routes and opens no ports" and gets no access to peers: both need a contract addition | `docs/modules/extensions.md` section 4 |
| K6 | Skills are linked into `<workspace>/.claude/skills` (`.codex`, `.grok`) and broken links repaired. Two computers working in one shared workspace could break each other's links | `docs/modules/shared_network_workspaces.md`; the effect itself not tested |
| K7 | The same document says a lost storage can stall ordinary operations; the soft mount avoids it (L1) but the file explorer and terminals must be walked | same |

**Code to change (for the design):** a file channel on the node-to-node connection; an extension role for shared files, with
own peers and a loopback port in its context (new contract version); the file server program; five page-bridge additions
(DC-005 to DC-009); the workspace menu group; the skill links (K6).

### Probe: one administrator step, several clients (2026-12-22)

Run `51062214285` (GitHub runners, throwaway branch `probe/834-once`); code `probes/once-and-many/`.

**Linux (ubuntu-24.04), `evidence/08-once-and-many-linux.txt`:**
- One `sudo` step (the folder, an `/etc/fstab` line with `user,exec`, `nfs-common`); after it the user mounts and unmounts
  three times without a password. REQ-003 is proven for Linux.
- One mount shows several shares, so a new share needs no new step.
- Three clients at once: 300 small files, 3 git commits and a 60 MB file each, 4.2 s together. No wrong content, clean
  repositories. Changes were seen by the others at once.
- Limits: the clients were three mounts on one machine, without network delay. Unmounting while a file is open is refused,
  also with force (the door must end the share, not the unmount). Hard links fail. Two writers of one file: the last wins.

**The AutoByteus NFS project (founder, 2026-12-22):** refactored in this ticket, the standalone tool retired, nobody uses it
(DEC-834-06). Read so far: its README and file list at `6fe01d6` (Go; `internal/setup`, `platform`, `backend`, `admin`,
`dashboard`, `docker`, `service`, `cli`; release and signing in `packaging/`). It has an untracked `task-plans/` folder in the
main checkout: leave it. The code must be read before the design says what stays.

**First look at the NFS project's code (2026-12-22, `6fe01d6`, read only; file list and function headers, not every body):**
- **Fits the new program:** `internal/platform/source*.go`, `volume_identity.go`, `volume_plist.go` and
  `internal/config/source_identity.go`: which folder may be shared, and the disk's own identity (APFS volume UUID and inode),
  so a missing or different disk at the same path can be recognized (review-1 B3). `packaging/sign-macos.sh` and the parts
  of `packaging/` and `release-nfs.yml` for four platforms, signing and notarization. `go.mod` has no dependencies today;
  the probe's server library (`go-nfs`) would be the first.
- **Goes:** `internal/backend` (Apple nfsd, Ganesha), `internal/admin`, `adminwire`, `dashboard`, `docker`, `service`,
  `setup` (privileged plan/apply), `cli` setup and connect, `packaging/engine`, `packaging/Dockerfile`, their tests.
- **In use?** No shared mount exists on this Mac (`/Volumes` holds only the system disk), and the founder says nobody uses it.

## The screens are approved (2026-12-22, `b61c3b4f`), under the founder's rule above

Round 2 (D1-D4) was clicked through by me: all as asked. Mac results: `evidence/09-mac-vm.txt`. For the design:
- On a Mac each share is mounted at `/Volumes/autobyteus-files/<name>`, never the root itself (macOS deletes a mount folder that
  is directly in `/Volumes`). On Linux one mount of the root works too (evidence 08).
- A disconnected share's folder is locked (555), so nothing is written into it by mistake.
- **Still open, to test with the signed app on a Mac with its protection on:** macOS's question for an external disk or a network
  folder, and whether AutoByteus notices a later "allow" without a restart. If not, "goes on by itself" in that one state becomes
  "restart AutoByteus". On the storage computer the shared path is a link, so programs may show the real folder instead (REQ-007).
- The two virtual Macs are deleted; the downloaded image stays in `~/.cache/mac-vm-834` for the end-to-end tests.

## Channel, door and our own file server (2026-12-22): evidence 10, 11, 12

Prototypes in `probes/channel/` and `probes/linux-helper/`. A Mac and a Linux virtual machine on this computer, throwaway
folders. The storage side ran on the host, the connecting side in the virtual machine (and two at a time where it says so).

| # | Question | Result | Evidence |
| --- | --- | --- | --- |
| P-1 | Can one encrypted stream per connected share carry the file traffic? | Yes. 140 MB/s each way; TLS 1.3 with both certificates pinned. A wrong key, a wrong node, an unknown share and one changed bit are refused | 10 |
| P-2 | Does the mount need a password after the one step, and can another program on the computer use the door? | No password. A guessed or already used token is refused | 10 |
| P-3 | Is the `go-nfs` library good enough? | **No.** With two computers, the first one's text was lost 3 of 3 times (a create emptied the other's file), and both could take the same lock file (187 + 198 of 200). Our own NFSv3 server: 3 of 3 kept, 104 + 96 = 200 | 10 |
| P-4 | Speed on one network | 500 small files 1.2–1.3 s; git commit about 5 s for 500 files; status 0.06 s; 200 MB about 4 s (Mac). Linux: 374 MB/s writing, 309 MB/s reading | 10, 11 |
| P-5 | Must a new file be on the disk before the answer? | Per file 7.68 s for 500 files, against 0.85 s when it is written within a second | 11 |
| P-6 | The connection is lost | Away 3 s: a pause. Away 14 s: errors after 5 s. The storage program frozen: errors after 12 s on both systems. Afterwards work goes on; nothing written before was lost | 10, 11 |
| P-7 | The storage program restarts, or another computer renames a folder, while files are open | Open files stay usable; the rename is followed | 10 |
| P-8 | An exFAT disk (common on USB disks) | The first version failed (exFAT reuses inode numbers); after the correction all right, also when the disk is pulled and put back | 10 |
| P-9 | Linux: one administrator step, then no password | A root-owned helper with one sudoers line; ten misuses refused; a changed copy refused. No `nfs-common` needed | 11 |
| P-10 | Linux: AutoByteus crashed and left a mount | `/proc/self/mountinfo` finds it without touching it; `umount -c -f -l` removes it in 0.01–0.03 s | 11 |
| P-11 | A big copy on a slow disk | Fixed with at most 16 MB on the way. A disk stalled 15 s gave no error. The link cut 3 s in a copy: right contents, 7–10 s. **One run of five took 38 s; not explained, not reproduced** | 11 |
| P-12 | The stream through the network program's relay | Works (a stand-in relay) | 12 |

What the prototypes taught, used in the design:
- On a Mac the mount option `dumbtimer` is required; without it a slow answer is taken for a lost one.
- `ws` does not report `close` while its receiver is paused: both ends keep reading and have their own liveness check.
- A resent call that changes a name (create, rename, remove) must get the first answer again, not be done twice.
- A slow machine must be told from a dead one: any byte received counts as alive.

## Code facts for the design (2026-12-22, `08e2a74b86`; server paths are under `autobyteus-server-ts/src`)

**Checked against `0b243f0d3e` on 2026-12-23** (`git diff 08e2a74b86..0b243f0d3e`): nothing changed under `extensions/`, `remote-collaboration/`, `private-network/`, `workspaces/` or `api/security/`. autobyteus-916 lets another node's MCP client use `/mcp/gateway` over this node's own TLS port, checked by a fingerprint in the copied address. It changes no peer request (`/rest/remote/*`): C-7 and C-8 hold. It adds `certificateFingerprint` (`autobyteus-ts/src/node-certificate/certificate-fingerprint.ts`) and takes NAS-90 to NAS-93. The skill changes remove unused methods the design does not name.

| # | Fact | Source |
| --- | --- | --- |
| C-1 | An extension's part gets a context per role (`privateNetwork`, `hostNetwork`, `shortDir`), built in `ServerPartHost.bind`. `status()` keeps only `ready` and `message` | `extensions/server-parts/server-part-host.ts:32-36, 135-183, 165-171` |
| C-2 | Contract versions 1–4; a role names the version it needs; an unknown role reads as none | `extensions/domain/extension-description.ts:17, 28-33` |
| C-3 | "Not in a container" is a list of roles | `extensions/domain/extension-availability.ts:8` |
| C-4 | Core asks a role's provider through `enabledProvider` and `callAction`; nothing is cached | `extensions/services/extension-manager.ts:202, 230`; model: `computers/computer-engine-role.ts` |
| C-5 | Extensions are built after the node connection, so the part can be given it | `compositions/build-studio-server.ts:292-310` |
| C-6 | Every part is stopped at turn off, update, remove and quit, with 5 s | `extension-manager.ts:77, 291`; `server-part-host.ts:11` |
| C-7 | One owner of the way to a peer (`PeerConnector`), one of its signature (`PeerRequestSigner`), one of the check at the receiving side (`PeerGateway.admit`) | `remote-collaboration/channel/peer-connector.ts:115`, `peer-request-signer.ts`, `peer-gateway.ts:463-491` |
| C-8 | The connection of a peer on the plain network is HTTP; a request's body hash is signed, a WebSocket's later frames are not protected | `peer-request-signer.ts:30-38`; `peer-connector.ts` |
| C-9 | A peer has `relation` (`own`, `teammate`) and `computer` (an agents' computer) | `remote-collaboration/domain/peer-node.ts` |
| C-10 | An accepted socket registered with `registerOpenSocket` is closed when the pair ends | `api/security/node-access-gate.ts:131` |
| C-11 | Files of a delegation: each is opened and checked against the workspace, hashed, asked for, then uploaded | `agent-collaboration/execution/remote/outgoing-files.ts:42-56, 103-140` |
| C-12 | The receiver checks the files and plans their paths in the agent's own folder | `remote-collaboration/inbound/received-files.ts:128, 136` |
| C-13 | A workspace path is normalized, not resolved through links | `workspaces/workspace-path-utils.ts` |
| C-14 | Skills are links `<workspace>/.<tool>/skills/<name>` to a folder on this computer; a broken link is removed and made again; released links are removed | `agent-execution/backends/shared/workspace-skill-materializer.ts`, `workspace-skill-links.ts` |
| C-15 | The page bridge sends the locale once; a failed call carries only a message; the list is read every 4 s | `autobyteus-web/services/extensions/extensionPageBridge.ts`; `stores/extensionsStore.ts` |
| C-16 | AutoByteus's own app documents the retired tool: Nodes → NFS Guide | `autobyteus-web/components/settings/NfsGuideCard.vue`, `NodeManager.vue:65-101`, `NodeManagerTabs.vue:47`, `utils/nfsLauncherCommands.ts`, 41 texts per language, `docs/nfs_guide.md`, `docs/settings.md:266`, `RELEASE.md` "AutoByteus NFS assets", `autobyteus-server-ts/docs/modules/shared_network_workspaces.md` |
| C-17 | Files already large: `extension-manager.ts` 537 lines, `peer-client.ts` 535, `workspace-skill-materializer.ts` 502, `peer-gateway.ts` 492, `ChatWorkspaceMenu.vue` 434 | line counts |
| C-18 | K6 (two computers and one workspace's skill links) follows from C-14 by reading: the link's target exists only on the computer that made it, so the other sees a broken link and replaces it, and the first loses its skill. Not run with the real agent programs | C-14 |

## The node's own use of a shared folder (2026-12-23, after ARCH-REV-001)

- **C-19 (AR-001, established by the reviewer's measurement and confirmed by reading):** the server and `autobyteus-ts` use a workspace with blocking calls and start programs in it (`claude-sdk-client.ts:102`, `claude-sdk-process-owner.ts:86`, `codex-app-server-client.ts:101`, `autobyteus-ts/src/tools/file/workspace-path-utils.ts:22,27`, `tools/terminal/execution-cwd.ts:16,21,35`, `api/rest/workspaces.ts:45`). With the stream in the same thread such a call waited 62 to 125 s.
- **P-13:** with the stream in a child process on both computers the same calls take milliseconds; two nodes that use each other's folder with blocking calls at the same time: 0 failures in 9,000 (Linux) and 4,000 (macOS) calls each, slowest 134 and 166 ms; storage lost: one wait of 5.0 s, frozen: one of 13.1 s, then errors at once. Evidence 13.
- **P-14:** a save that would leave the end of another computer's text can be prevented by the server: it answers such a create once so that the client looks again. All save, append and open cases then pass on Linux 7.0 and 6.8 and on macOS 26, and 640 opens by 8 programs at once give no error (`evidence/14-look-again-before-a-create.txt`, `probes/look-again/`).
- **P-15 (2026-12-24, after CRR-005):** a shorter memory in the Mac's file client, 1 ms each way, one VM (`evidence/15-shorter-memory-on-a-mac.txt`, `probes/mac-cache-options/`). Commits refused when the Mac looked just before and commits at once after the other computer: 39 of 40 with the design's 3 s, 15 of 40 with 1 s, 0 of 40 with folders not remembered or `noac`; every refused commit worked at the next try, and `git fsck` was clean. Cost of never refusing: 500 small files 32 s instead of 11 s, a commit of them 162 s instead of 43 s, five `git status` 28 s instead of 2.5 s. The rate is far above API/E2E's 1 of 20 and 2 of 5, because there more than 3 s often passed since the Mac's last look. So within the 3 s a refusal is the rule, not a rare case.
- **P-16 (2026-12-24, after ARCH-REV-007):** the Mac's 3 s also let an edit remove another computer's change (the reviewer: 49 of 90; Linux and a local folder: none). With files not remembered (`acregmin=0,acregmax=0`, folders 3 s) none of 90, and no commit refused. That alone breaks big files: macOS asks once per read of a program, 111 s for 200 MB read 8 KB at a time instead of 3 s; larger blocks do not help. A door that repeats an answer for 50 ms brings it to 4.5 s, and edits, appends, git, 640 opens at once, all save cases and lost or frozen storage stay right. `nonegnamecache` costs nothing measurable and ends "is it there? no: write it" over a file another computer has just made (15 of 15 before, 0 after). In the same moment the old text is still possible: 15 of 15 with no pause at all, 2 of 15 after 20 ms, 0 after 100 ms (`evidence/16-files-not-remembered-on-a-mac.txt`).
- **P-17 (2026-12-24, API/E2E round 2):** what files not remembered cost when writing 500 files of 4 KB, 1 ms each way, built program: `cp` 77 s (23 s with the old options), tar 35 (19), git clone 87 (64), Python 20 (12), Node 21 (13), temporary file and rename 36 (24). P-16 had measured only a shell loop and called it 1.3 to 1.5 times. A door that also learns from the answers to the Mac's own saves: `cp` 47 s, git clone 75, the others a little less (`evidence/17-writing-many-files-on-a-mac.txt`).
- **P-18 (2026-12-24, after delivery's check N-1):** in a refused app `umount -f` is blocked ("deny(1) file-unmount") and `diskutil unmount force` works in under a second, with macOS's protection on. macOS does not block `umount` every time. Both ways take at most 0.2 s, except the disk service right after the stream ended, on a folder nobody had looked at: 4.1 s (`evidence/18-unmount-when-macos-refuses.txt`, `probes/mac-refused/`). How to turn the protection on in a virtual Mac: the delivery engineer's steps, `release-deployment-report.md` and evidence 18.
- **P-19 (2026-12-24, after API-REV-003):** with the signed app, macOS after "Don't Allow" refuses `rmdir` of the empty folder for about 1.5 minutes after the unmount and the next mount for up to 62 s here (API/E2E: up to about 3.5 minutes), and lets both through afterwards, or at once after "allow". The changed extension passed every step in the signed app: Disconnect, Dismiss, Connect again, Turn off and on, quit, kill, allow (`evidence/19-refused-with-the-signed-app.txt`, `probes/mac-signed-app/`). An unmount of 10.7 s came from macOS's disk service, which waits 10 s for a program that does not answer. P-18 was right about the unmount, but its small test app never removed the folder, mounted again or turned the extension off.
- **C-20:** a worker thread cannot be given an accepted connection; a child process can (`child.send(message, socket)`), also for a connection from the private network's Unix socket. Established by running (evidence 13).
- **C-21:** `@fastify/websocket` upgrades inside its route handler, so a route that hands over the raw connection must take it before, in `preHandler`. Established by reading and running.
- **C-22:** the server listens before the extensions start, and an action reaches a part that is not started yet (`server-runtime.ts:253, 274`; `extension-manager.ts:202-226`).
- **C-23:** a held skill link is kept by the path of the workspace; its release removes whatever ends at the same skill (`workspace-skill-materializer.ts:484`, `workspace-skill-links.ts:116-129`). A running agent's ordinary link would thus be taken for the project's own, or remove the shared entry (AR-004).
- **C-24 (by reading):** every runtime resolves a run's folder at `WorkspaceManager.getOrCreateRunWorkspace` (`workspace-manager.ts:165-174`; callers: the Claude and Codex resolvers, the AutoByteus factory `:303`, and `published-artifact-publication-service.ts:99`). It touches no file of a registered folder. The callers pass its error on when the folder is registered. An error there becomes `ACTIVATION_FAILED` with its text (`agent-run-command-coordinator.ts:117`), and the page shows that text as the error in the chat (`agentStreamSendAdmissions.ts:51`, `localUserSubmission.ts`, `ErrorSegment.vue`).
- **C-25 (by reading):** nothing checks the folder before the agent program starts: `canScopeProcessCwd` answers false for a lost folder and the start goes on (`claude-sdk-client.ts:97`), so the user would see the raw error of the failed start. A running agent's program lives on between messages; a failed tool shows its error in its own card.
- **C-26 (by reading):** after listening the node wakes the runs that were busy and brings back those a person started (`server-runtime.ts:270`, `restart-resumer.ts`, `running-run-restorer.ts`), 3 at a time, before and beside `extensions.startEnabled()` (`:274`). Every guard (root still there, Task open, already live, reminder already taken) is asked when a run's turn comes, so a later turn is safe. A run not yet handled stays in the running-run record, so the next start takes it again. An agent started before the mount never sees the files (`review-evidence/arch-rev-002/`).
- **C-27 (by reading):** `callAction` refuses during an extension's whole Update (`extension-manager.ts:204`, `:444-464`), and fails when its part cannot be loaded. The Claude and Codex skill materializers are made while the host is built (`create-process-agent-provider-factory-builder.ts:50, 57`), before the extension manager (`build-studio-server.ts:226, 305`); the Grok and DeepSeek ones at first use.
- **C-28:** a run's folder is in its own file: `workspaceRootPath` of an Agent run, `launchConfiguration.workspaceRootPath` of each Team member (`run-own-agents-reader.ts`, `listingFactsOf`).

## Supplement inventory

| Artifact | Purpose | Owner | Status |
| --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7` and its `visual-references/` | The approved screens (behaviour-defining) | Product Team | Approved (DEC-834-08) |
| `product-design-request.md`, `product-design-review-1.md`, `-2.md` | The brief and my two rounds of findings | Solution Designer | History |
| `evidence/01…19` | Outputs of the probes | Solution Designer | Evidence |
| `probes/` | The prototypes. Not product code; the build starts from the design, not from them | Solution Designer | Evidence |

## Not proven

| # | What | When it is checked |
| --- | --- | --- |
| N-1 | macOS's question for an external disk or a network folder, and whether AutoByteus notices a later "allow" without a restart (O-1…O-5 of the screens) | With the signed app on a Mac virtual machine with its protection on, before release |
| N-2 | A real slow network; a real external disk; exFAT on Linux; x64 computers | End-to-end tests; what stays open is told to the founder |
| N-3 | A Mac connected to Linux storage, and the reverse | End-to-end tests with the two kept virtual machines |
| N-4 | The door as part of the Go program (the prototype's door was JavaScript) | The build's first step |
| N-5 | Two computers' skill links in one shared workspace with the real agent programs | The build's own step, before the rest of that part |
| N-6 | The one 38 s run of P-11 | The same test, repeated many times, with the built program |
| N-8 | The carrier as built: started from the packaged desktop app (Electron as Node), and for a peer reached through the network provider's relay. Evidence 13 ran it with plain Node, by network and Unix socket; evidence 12 ran the same stream through the relay in one process | The build's first step |
| N-9 | How the real agent programs (Claude, Codex) behave when the folder they work in is lost and comes back: error of a tool, end of the turn, or end of the program | The build's first step, with N-5; then AC-022 |
| N-7 | Taps inside an extension page on a real phone; Safari | API/E2E |
