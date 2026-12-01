## Private Network: your nodes find and pair with each other, and access codes replace setup codes

(For the release that includes this change. User-facing. Existing pairings must be made again and the Docker launcher changes, so there is a "What you need to do" section.)

## What you need to do

- **Pair your nodes again, once.** The first time the new version starts, every existing pairing shows **Pair again** in Nodes → Manage Nodes, and the nodes stay in your list. Press **Pair again** on a node you control (one click), or ask the owner of someone else's node to accept. A node that runs an older AutoByteus says so ("Update it, then pair again"). Until a pair is made again, agents on the two nodes cannot work together.
- **Update the Docker launcher together with your nodes.** `autobyteus-docker setup-code` is gone; use `autobyteus-docker access-code --name <node>`. An older launcher asking an updated node gets "unknown command". An updated launcher asking an older node tells you to update that node first (`autobyteus-docker update --name <node>`). Run `autobyteus-docker install` to update the launcher.
- **Setting up a node over your local network:** allow that network for the node first (Docker: `--allow-local-network`). A node that does not accept local-network connections cannot be set up through its local address.
- **There is no collaboration switch any more.** A node works with exactly the nodes it is paired with. The old setting is removed from the node's settings file.

## What's New

- **Private Network (Settings → Extensions).** Install it on any node and sign in with Tailscale: the node becomes its own machine on your private network, with no administrator password and no system VPN, and your computer's own Tailscale app is untouched. The card shows this node's private address, your account and the network's machines, and says plainly when Tailscale is waiting for you to approve the machine, when the sign-in expired, or when the network cannot be reached.
- **Find nodes without typing addresses.** With **Visible on my private network** on (off by default), your other nodes and teammates' nodes appear under **Found on your private network**. **Visible on my local network** (off by default) does the same for colleagues on the same office network, without Tailscale.
- **Pairing in one click.** Your own nodes pair with **Pair**. Someone else's node pairs when its owner presses **Accept** ("<name>, added by <account>, wants to pair"); you can cancel a request, and a rejection stores nothing. You can also pair by typing an address, with the same Accept.
- **Access codes.** A node's access code (`abps_…`) carries the node and its address, so one paste into **Add a node** adds and connects it. Make one with `autobyteus-docker access-code`, with `node dist/node-access-cli.js access-code` on a server install, or with **Create access code** on a node you control (valid once, for 30 minutes).
- **Reach a node over the private network from the desktop.** Once this computer's own node has joined, the desktop reaches nodes at their private addresses through that node's connection, so this computer needs no Tailscale app of its own for it. A phone with the Tailscale app on the same network reaches a node's private address as well.
- **Controlled by.** On a node you control, see which desktops hold control (name, since, last used) and revoke another one. **Remove** gives up this app's control and unpairs first.
- **Nodes are signed.** Every request between paired nodes is signed with the node's own key. Being on the same network grants nothing, and a paired node never gets control.
- **The Manage Nodes page fits its cards.** Its parts switch between stacked and side by side by the width of their card, not the window's, so the page reads at small window sizes and at the larger Display sizes. A node you have not paired with shows one line of information; the action is the row's **Pair** (or **Connect** when the node needs its access code).

## Good to know

- Nothing is published to the public internet: the node is reachable on your private network only through AutoByteus's network program, and the program opens no port on your computer's network interfaces.
- The network program sends no logs to Tailscale.
- Private Network is an optional extension. It is installed from AutoByteus's signed list like Voice Input, and the extension downloads the network program (a separate, versioned download).
- Removing a machine from your Tailscale network ends its access within seconds.
- Going back to an older version of the app: the older app pairs by invite text and a shared secret, which this version removed, so nodes would have to be paired again there.
