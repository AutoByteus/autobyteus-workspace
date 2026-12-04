## What you need to do

- **Use this version, not v1.5.15-beta.9.** v1.5.15-beta.9 was never completed: its Docker image and server packages could not be built, so no node can update to it and no desktop is offered it. This release is the same changes plus the fix.
- **Update the app and every node you use together.** This beta changes how the desktop app and a node talk to each other. A beta.10 app on an older node shows single-agent conversations empty, and opening a Team member fails; an older app on a beta.10 node does not work either. Your saved runs are not changed.
  - **A remote node:** open Settings → Nodes and update it from its server cell, or switch on "Update automatically" there and the app brings the node to its own version.
  - **A Docker node,** on the computer that runs it: `autobyteus-docker update --all --version 1.5.15-beta.10` updates the server inside each running node; the container, image and data stay. A node on the beta track (its saved tag is `beta`) also takes plain `autobyteus-docker update --all`.
  - **A node that cannot be updated yet:** stay on beta.8 with the beta.8 app until it can.
  - The phone apps show the node's own screens, so they need no step of their own.
- **Docker nodes: the launcher is unchanged since beta.8,** so there is nothing new to install. As in beta.8, a node made by an older launcher is recreated once, at its next `autobyteus-docker upgrade --all` (or `access-code`), to add an ownership label; its name, data volumes, ports and workspaces stay the same.
- **If you turned on Applications and installed an application from a GitHub link:** installing from a GitHub link is removed. Settings → Applications now installs from AutoByteus's signed list, from a file, or from a folder, and an application installed from a GitHub link is no longer shown. Install it again from a file or a folder.
- **If you build applications with the devkit and use `autobyteus-app config`:** it runs in the AutoByteus you have installed and needs this release or a newer one. With an older AutoByteus it stops before it asks for anything and tells you to update.

## Fixed since v1.5.15-beta.9

- The Server Docker image and the server packages build again (a package manifest was missing from the Docker build, which stopped v1.5.15-beta.9 before it could publish them).

## Known problems in this beta

- In a Team's Settings, the red stop icon stops the whole Team and sits next to a member's name; on an Antigravity Team, stopping one member can turn the Team's dot grey.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.15-beta.8...v1.5.15-beta.10
