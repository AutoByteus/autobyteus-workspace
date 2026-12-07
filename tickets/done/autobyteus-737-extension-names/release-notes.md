## Private network and Tailscale

- **The extension that joins your private network is now called Tailscale.** Before, it was called "Private Network", which is also the name of the Nodes card, so the two were easy to mix up. The Nodes card is still called Private network. It now lists the network providers installed on this computer. With none installed it says "No network provider is installed on this node." and offers **Install one in Extensions**. Settings → Extensions has a new **Network providers** group, where Tailscale is listed today.
- **A paired node shows the network it was paired over.** A node you paired over your private network now reads "Paired over Tailscale". When that network is not on, it also says "Tailscale is not on", so you can tell why the node cannot be reached.
- **A node is trusted over a network only through the network it was paired on.** A paired node's machine name now counts only on the network it was paired over, so a machine of the same name on another network provider is refused.
- **The program is renamed AutoByteus Tailscale** (version 0.2.0 of the same program, in the repository AutoByteus/autobyteus-tailscale). Updating the Tailscale extension to version 1.1.0, when Settings → Extensions offers it, replaces the old program and keeps your Tailscale membership: the computer stays the same machine on your network and stays connected.

## Your data

- **This release converts stored data once, at the first start.** Your Private Network extension becomes the Tailscale extension, with its sign-in, its connection and its settings kept as they were. Nodes you paired over the private network keep their pairing and record which provider they were paired through. Nothing needs to be signed in or paired again, and your Tailscale membership is not touched.
- **This release cannot be rolled back.** Because the stored data is converted, do not install an older version of AutoByteus after this one. If you need to go back, contact support.

## What you need to do

- If your AutoByteus is older than this version, Settings → Extensions may show a second entry, Tailscale. Don't install it: update AutoByteus, and your Private Network extension becomes Tailscale by itself, staying connected.
- Nothing else. When Settings → Extensions offers Tailscale 1.1.0, you can update it at any time. It is optional, and your connection stays up.

Checked here: a node set up as the earlier release leaves it (the old extension, joined, with paired nodes) was started on this version, converted, updated to Tailscale 1.1.0 and started again, staying joined with its network membership unchanged; the Nodes card and Extensions page were checked in a browser in English and Chinese. Not tried: an update on a real Tailscale network from your own nodes.
