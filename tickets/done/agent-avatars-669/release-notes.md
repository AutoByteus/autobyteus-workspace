## Agents, teams and orgs can have a picture in their package, and it shows everywhere

(For the release that includes this change. User-facing. No user action is needed, so there is no "What you need to do" section.)

- **A package can carry pictures.** Put one file named `avatar.png`, `avatar.jpg`, `avatar.jpeg` or `avatar.webp` in an agent's, team's or org's folder, beside its `agent.md`, `team.md` or org file, and that definition shows it. It works for packages from GitHub and from a folder on your computer, at import and at every update: replace the file and update the package, and the new picture shows. The file can be up to 1 MiB and must really be a PNG, JPEG or WebP; a square picture of 256 px or more looks best. SVG and GIF are not read.
- **A picture that cannot be used never stops anything from loading.** A file that is too large, is not an image of its type, or a second `avatar` file in the same folder is ignored with one line in the node's log, and the usual initials or icon show instead.
- **Your own picture comes first.** The order is the picture you set yourself, then the package's picture, then the initials (agents), the team icon or the org icon. When you reset your picture, the package's shows again. In the editors the package's picture appears with the caption "From the package" and no Remove button; Remove is offered only for a picture you set yourself.
- **The picture shows wherever the agent or team shows.** On the desktop: the Runs view, the Workspaces tree (the Project Task Manager, its delegated agents and teams, and team members), the chat assistant row, the workspace headers, and the catalog cards and details. On the phone: every row of the run list, at every depth. Ten copies of one agent show the same one picture, and each row's text tells them apart.
- **The phone loads each picture once.** The phone reads it from your node with its own credential, never in the address, and shares it between all the rows that show it.

### Good to know

- A run that belongs to another node, which you have paired, shows the initials or the icon, not a picture: this node cannot serve another node's pictures.
- If the phone cannot load a picture, or its first list of pictures, the rows show the initials or icon until you reload the page or a definition changes.
