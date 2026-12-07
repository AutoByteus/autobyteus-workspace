# Upgrade test: released 1.5.14 → release candidate 1.5.15 (autobyteus-756)

**Result: PASSED.** Every data step succeeded, nothing was lost, and everything tried still opens and
works. 2026-12-07.

## What was tested

| | Old (made the data) | New (started on the same data) |
| --- | --- | --- |
| Desktop | the released 1.5.14 macOS arm64 app | a local unsigned build of `7bba46634d` as 1.5.15 |
| Docker node | the published `autobyteus/autobyteus-server:1.5.14` image | the server package built from `7bba46634d` (Dockerfile target `server-package`), mounted over the image's own, on the same volumes |

Both ran in their own folders and containers (`/private/tmp/dlv756`, `dlv756-*`), bound to this
computer only (ports 47561 and 47563), with a made-up model server instead of a real provider. Neither
the founder's data, desktop app nor nodes were touched.

**Made-up data created with 1.5.14:** network settings; a custom model provider; two agents, an agent
team and an agent org; agent, team and org runs with messages, attached files and delegations; a
Project with two Tasks (one blocked by the other, one comment); the installed Brief Studio app (built
from the 1.5.14 sources) with saved launch settings, a folder inside the app's own storage, a brief, a
note and a run; a paired phone; a node in the desktop's list; node pairing with work sent both ways; a
stand-in for an old Voice Input install.

## The data steps that ran

No database schema change since 1.5.14. Failures: 0.

| Step | Desktop | Node |
| --- | --- | --- |
| `20261130_message_sender_marks` | 2 messages marked | 1 marked |
| `20261201_peers_to_node_keys` | 2 done | 2 done |
| `20261204_application_short_folders` | 5 done | nothing to do |
| `20261206_extension_private_network_tailscale_id` | nothing to do | nothing to do |
| `20261206_peer_private_network_provider` | nothing to do | nothing to do |
| Desktop removes the old Voice Input install | its 3 files removed, no other file | not applicable |

Also expected: `ENABLE_REMOTE_COLLABORATION` and the retired `DATABASE_URL`, `DB_TYPE` and
`AUTOBYTEUS_LOG_DIR` lines leave the settings file; the database itself is not touched.

## After the update

- **Data:** every old database row is still there (the only new rows are the five step records).
  Every old message is shown. Attached files are identical. Projects, Tasks, definitions, settings and
  the paired phone are unchanged. One message from a team teammate now reads as its text plus the
  sender instead of the earlier "You received a message from…" wrapper.
- **Old runs:** agent, team and org runs open with their history and continue.
- **Installed app:** opens without being rebuilt, shows the old brief, creates a new one and starts a
  new run in the renamed folder.
- **Phone:** the sign-in made before the update still works; the phone page shows "Connected" and the
  old runs (40 requests, all answered).
- **Nodes:** the desktop keeps its access to the node. The Nodes page says "Paired before the update";
  one click on **Pair again** restored it, and work was sent in both directions.
- **Second start:** no step ran again and nothing was removed.

## What a user has to do or will notice

1. Update the desktop and every node together.
2. Pair paired nodes again (**Pair again** on the Nodes page).
3. Install Voice Input again if they used it (Settings → Extensions, about 2 GB).
4. Going back to an older version is not supported after the update.
5. Runs and folders of installed apps are hidden from the run list and Workspaces unless **Show
   application runs** is on (Settings → Server Settings → Basics → Applications). Nothing is deleted.

## Found, not blocking

See `follow-ups.md`: FU-001 (empty Runtime field in app settings, new since 1.5.14, setting kept and
used), FU-002 (delegation refused just after a node restart, already in 1.5.14), FU-003 (cosmetic), FU-004 (one
setting description names the wrong settings page).

## Not covered

- Windows and Linux desktops (the data steps are the same server code).
- An application installed from a GitHub link in 1.5.14. That way of installing was removed on the
  founder's decision (autobyteus-applications catalog work); the release notes say what to do.
- The node's own update path (the new package was mounted instead of downloaded and verified).
- Real provider models.
- The native phone app shells (they show the node's phone page, which was tested in a browser).
- Other older application folder name shapes (covered by autobyteus-732's own upgrade checks).

## Evidence (`evidence/delivery/upgrade-test/`)

`data-steps-desktop.txt`, `data-steps-node.txt`, `compare-first-start.txt`, `compare-second-start.txt`,
`model-list-after-restart-1.5.14.txt`, `screens/`, `scripts/`. In the comparisons, the `404` lines for
the app's `backend/graphql` address are the old route 1.5.15 replaced with its protected app pages; the
same brief was read through the new page (`screens/app-old-and-new-brief.png`).
