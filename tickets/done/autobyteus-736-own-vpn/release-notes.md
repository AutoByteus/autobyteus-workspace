## What you need to do
- Update your nodes together with the app. This version's Settings → Extensions and its list of found nodes ask a node for information that an older node does not have.

## What's New
- Added support for **Your VPN**: use the VPN your computer is already on, such as WireGuard or OpenVPN, as the private network between your AutoByteus nodes. It appears under Settings → Extensions → Network providers once the extension is published. Install it, press **Use this network** on each node, and use one access code once. Nothing is opened to the internet, and every request still needs its credential.
- While Your VPN is in use, a node accepts connections from that VPN at once, with no restart and nothing to type. Access codes carry the node's VPN address.
- **Visible on my VPN** and **Found on your VPN** let nodes on the same VPN find each other, then control one with its access code or pair with it.
- Switch a node between Tailscale and Your VPN in one step. If the new network does not become ready within a minute, the node goes back to the old one.

## Improvements
- Your VPN is for AutoByteus running directly on a computer. A node in Docker cannot see the computer's VPN and says so.
- Looking for nodes works on VPN networks of up to 254 addresses, on AutoByteus's default ports. On a larger network, add a node with its access code or pair by its address.
- Not tried yet: the official WireGuard app on macOS, and Windows with all traffic sent through the VPN. Phones over a VPN were not tested.
