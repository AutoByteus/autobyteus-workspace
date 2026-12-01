## What you need to do

- **Pair your nodes again, once.** The first time the new version starts, every existing pairing shows **Pair again** in Nodes → Manage Nodes, and the nodes stay in your list. Press **Pair again** on a node you control (one click), or ask the owner of someone else's node to accept. A node that runs an older AutoByteus says so ("Update it, then pair again"). Until a pair is made again, agents on the two nodes cannot work together.
- **Update the Docker launcher together with your nodes.** `autobyteus-docker setup-code` is gone; use `autobyteus-docker access-code --name <node>`. An older launcher asking an updated node gets "unknown command". An updated launcher asking an older node tells you to update that node first (`autobyteus-docker update --name <node>`). Run `autobyteus-docker install` to update the launcher.
- **Setting up a node over your local network:** allow that network for the node first (Docker: `--allow-local-network`). A node that does not accept local-network connections cannot be set up through its local address.
- **There is no collaboration switch any more.** A node works with exactly the nodes it is paired with. The old setting is removed from the node's settings file.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.15-beta.6...v1.5.15-beta.7
