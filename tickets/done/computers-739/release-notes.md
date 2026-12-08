## What you need to do

- **If your agents used sandboxes:** in each such agent's tool list, replace `create_sandbox`, `run_in_sandbox` and `destroy_sandbox` with `create_computer`, `run_in_computer` and `destroy_computer`, and use the `autobyteus-computers` skill instead of `autobyteus-sandboxes`. The old names no longer exist.
- **Docker nodes need a new image for this release,** not only an in-place update: run `autobyteus-docker upgrade --all` on their computer. `autobyteus-docker status` shows the exact command for a node that cannot update in place.
- **Do not go back to an older version after updating.** The first start converts sandbox data once. If you need to go back, contact support instead of installing an older version.

## What's New

- **Computers:** an agent can create a disposable Linux desktop with its own web browser, run commands in it and use the browser. Nothing of yours is inside it except the folders the agent shares with it. It can also hold AutoByteus, to try out an agent package. Needs a Mac with Docker Desktop.
- **See and take over a computer's screen:** the **Computers** tab shows each computer of the run you are viewing. Watch it, or switch to Control and sign in to a website yourself. **Open computer** on the agent's step takes you there.

## Improvements

- The **VNC Viewer** tab is now called **Computers**. On the phone the tab has the new name and still shows the node's own desktop only.
- A computer is removed 30 minutes after its last use, so no lifetime has to be chosen.
- Sandboxes left from the previous version are removed at the first start; their result files are kept.
- A computer has full access to the internet and your local network, and whatever you sign in to inside it stays there until the computer is removed.
