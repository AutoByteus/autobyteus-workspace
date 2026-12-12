# Product Design Request — autobyteus-774: the Applications page

- Purpose: New Request
- Classification: `Product Design Requested`
- From: Solution Designer, Software Engineering Team (run `solution_designer_b3ac3a3a52b141f48f2dae3c90970542`)
- Date: 2026-12-11
- The founder's instruction for this request (2026-12-11): "Could you actually delegate to UI team to work on UI please"

## What the founder wants (his words, 2026-12-10)

"I kind of have a feeling that the applications from the settings page is redundant. Why don't we just show it? ... Why not
directly show it under the applications menu that the applications page itself? ... then they can see what they have
installed and what they haven't installed. And the application they haven't installed ... they can click install and then
they can run. In one place ... And they can also install from the application package from the application page itself ...
Just like skills".

"now we can turn on the app? We could remove these applications setting now, right? ... now it's like publicly available now.
Maybe we can remove this setting now."

On Remove: "Keep the data ... The data should be kept to that correct behavior."

The Task also says: keep it simple; show the founder the page before building.

## The design question

Design the **Applications page** of the AutoByteus desktop app (`/applications`) so that, in one place, the node's owner:

1. sees the applications installed on the node and opens or runs them (today's page: cards with Open, or Running with Stop and Enter);
2. sees the applications of AutoByteus's signed list not installed yet, installs one, and then opens it;
3. updates and removes installed applications;
4. installs their own application from a file (`.tar.gz` someone sent) or a folder (developers), "the way the Skills page does it" — the Skills page has toolbar buttons (Sources opens a dialog with the list of sources and an Add field, Reload, Create skill).

Settings → Applications goes away, so everything it does must have a home on this page (requirements doc REQ-002):

- list app card states: Not installed → Install; Installing…/Updating…/Removing…/Working… (another window holds it); Installed → Open, Remove; Update available (`1.2.0 available`) → Update to 1.2.0; Needs a newer AutoByteus (install or update); Failed with the node's reason (and "the installed version still works" for a failed update); No longer in the list (stays installed until removed);
- list banners: cannot be reached / could not be verified (with Try again; installed apps keep working); the list is empty;
- install from a file: warning before install ("AutoByteus has not checked this application"), Replace confirmation when the same app is already installed from a file, refusal reason;
- install from a folder: path field; later **Reload**; Remove says the folder is not changed;
- Remove always asks; the confirmation says the app's secrets are removed and **its data is kept**; built-in apps cannot be removed;
- a folder package can hold more than one application (developer case): Reload and Remove act on the whole folder;
- which node: a desktop window may be bound to another node; a window without the owner credential can still open installed apps but cannot install, update or remove — today a note says "This AutoByteus does not control <node> yet. Connect this node in Nodes to manage its applications.";
- a new node with nothing installed: the page must invite installing.

## Already established (do not redesign)

- A phone (the mobile app) has no Applications page at all, today and after this change (installing is an owner action). No phone layout is needed.
- The on/off switch is removed; Applications is always in the left navigation.
- Remove keeps data (founder's decision).
- The list is fetched when the owner opens the page; installed apps show at once from the node while the list loads.
- What is in the list and how it is checked does not change.
- The app's own page (`/applications/<id>`), full mode, Stop/Enter and the running indicator in the left strip do not change.
- Server Settings → Basics keeps the "Show application runs" switch (only the Applications switch leaves).

## Feasibility

Every state above already exists in the product (Settings → Applications and the Applications page); nothing in this request
depends on unproven technology. The page can show, per installed application, where it came from (list, file, folder,
built-in), its version, and whether a list update exists.

## A starting sketch (not a requirement)

The Solution Designer made a quick static sketch before this request, to start the conversation; treat it as input you may
discard:

- `mock/M1-owner.png` — "Installed" and "Available to install" sections; Update on the card; Reload/Remove in a ⋯ menu
- `mock/M2-install-from-file-or-folder.png` — a toolbar button opening a dialog (like Skills → Sources)
- `mock/M3-new-node.png` — nothing installed yet
- `mock/M4-not-the-owner.png` — a window without the owner credential
- source: `mock/applications-page-mock.html`

Today's screens for reference: the founder's screenshot of Settings → Applications
(`/Users/normy/.autobyteus/server-data/projects/project_a1377344-25db-482a-97cc-ecfdb0fb495a/tasks/project_task_74038316-8fba-4b7f-8234-0ac26b9aa387/context/ctx_aa0079701aa0__40.png`)
and today's Applications page
(`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/done/application-full-mode-exit-732/evidence/api-e2e/round-2/api33-list/BRW-01-applications-page.png`).

Existing product code (for reference): `autobyteus-web/pages/applications/index.vue`,
`components/applications/ApplicationCard.vue`, `components/settings/ApplicationsManager.vue`,
`components/settings/applications/*`, `components/skills/SkillsList.vue`, `components/skills/SkillSourcesModal.vue`,
texts in `autobyteus-web/localization/messages/en/applicationsSettings.ts`, in the worktree
`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page` (branch
`codex/autobyteus-774-applications-page`, base `origin/personal` f527ea0a18). Please do not edit this worktree.

## What we need back

The founder-confirmed UI/UX result for the Applications page: the screens and states above (owner with apps installed and
available, new node, install-from-file-or-folder, each card state, banners, Remove confirmation, window without the owner
credential), with your specification and references, and the founder's confirmation reference. The Solution Designer then
integrates it into the requirements and designs the build.

## Canonical artifacts

- Requirements (Draft): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/requirements-doc.md` (UC-001..UC-013, REQ-001..REQ-009, DEC-001)
- Investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/investigation-notes.md`
- Revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/solution-revision-record.md`

## Route

Delegated to `/product_team` with `delegate_task` on the founder's instruction (no handoff rule covers Product Design in this
team; the founder named the team). Product Task id: recorded in `solution-revision-record.md` once returned.
