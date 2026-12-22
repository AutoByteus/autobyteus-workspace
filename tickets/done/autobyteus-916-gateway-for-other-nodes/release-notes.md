## What you need to do

- To use one node's tools from another node through the new https addresses, update **both** nodes to this version or later. An older node cannot connect to such an address.
- Use the gateway in **one direction only** between two nodes. If two nodes each add the other's gateway, a tool call is passed back and forth between them and fails, and it can leave thousands of connections open until you restart both nodes.

## What's New

- **Use this node's MCP tools from your other AutoByteus nodes.** **MCP Servers → MCP Gateway** now lists, besides this computer's address, the https addresses other nodes can use: for Docker on the same Mac, for your local network, and for your private network (Tailscale). Pick one, copy the JSON, paste it into **Bulk Import** on the other node with this node's gateway token, then **Sync Tools**.
- The connection is encrypted and there is no certificate to set up: the address carries this node's certificate fingerprint. The other node checks it before it sends anything, the token included. If another computer answers, it says so and asks you to copy the address again.
- The https addresses are for AutoByteus nodes. Programs on this computer use its own address, as before.

## Improvements

- If a node does not accept your local network yet, the page says so and links to Phone Setup, instead of showing an address that would be refused.
