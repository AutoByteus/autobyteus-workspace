# Investigation Notes: Desktop Control (autobyteus-60)

- Worktree/branch: `autobyteus-worktrees/autobyteus-60-linux-computer-use`, `codex/autobyteus-60-linux-computer-use`
- Base and finalization target: `origin/personal` at `3060fe3960`; also affected later: `AutoByteus/autobyteus-extensions`
  (read at `16d283b`) and `AutoByteus/autobyteus-agents` (operator skill, last change `a77bdb2`)
- Bootstrap: done. SR-006. Authorities read 2026-12-24: requirements-engineering, ticket-scope, finding-the-cause, handoff, reality-check;
  design gate: design-principles, design-spec template, project-documents, `DESIGN.md` of this repository and of autobyteus-extensions
- Status: feasibility proven in a GNOME test desktop; the user's own desktop was only queried (no prompt, picture or input)

## Findings
"Test desktop" is GNOME Shell 50.1 with xdg-desktop-portal-gnome 50.0 on Ubuntu 26.04, headless in a container
(`evidence/gnome-lab`), the user's versions, with a mock login service.

| ID | Finding | Established |
| --- | --- | --- |
| E-01 | User's desktop: Wayland, one 1920x1080 screen at scale 1, RemoteDesktop portal v2, ScreenCast v5, no stored grants. Python GObject and the GStreamer parts are present (`gstreamer1.0-pipewire` is a dependency of gnome-shell) | Measured, read-only queries |
| E-02 | The prompt has "Remember This Selection" (on) and "Allow Remote Interaction" (**off**) | Reproduced (`gnome-permission-prompt.png`) |
| E-03 | Sharing without interaction gives pictures but refuses input. A remembered view-only grant stays view-only: discard it and ask again | Reproduced |
| E-04 | With `persist_mode` 2 a new process restored the grant with no prompt in 0.03 to 0.05 s, with input allowed | Reproduced (`D.txt`, `E.txt`, `rd1.txt`, `rd2.txt`) |
| E-05 | The first pointer and keyboard event of a session is lost (GNOME seems to create the device then): 1 click gave 0, 3 gave 2; after a small move 1 gave 1. A Shift tap did the same for keys. Keysyms outside the layout are dropped silently; pasting through the session's clipboard delivered `äöü ß € 你好 Zażółć` exactly. Clipboard text can be read and set again | Reproduced |
| E-06 | GNOME's top-bar button closed the session at once and input failed after it. The remembered grant then reopened without a prompt, so a lasting stop is ours to build | Reproduced (`F.txt`) |
| E-07 | GNOME Shell inhibits remote access whenever the session mode disallows screencast, which includes the lock screen, unless it runs headless | Read (gnome-shell 50.1 `main.js`, `sessionMode.js`); the test desktop is headless, so not run |
| E-08 | Deleting the grant from the permission store makes a copied token useless: the prompt returns | Reproduced |
| E-09 | `org.gnome.Mutter.RemoteDesktop` accepted a session and input from an ordinary program with no prompt. So the prompt does not stop a harmful program running as the user | Reproduced in the test desktop only |
| E-10 | The desktop app's node process has the session bus, Wayland and runtime variables | Measured |
| E-11 | A new window does not get focus by itself; the check on the user's desktop starts only after his click on the test window | Reproduced |
| E-12 | The contract prototype did the whole flow; its results are in `results/prototype-contract.md` (P1 to P6) | Reproduced |
| E-13 | At a display scale other than 1, GNOME takes positions in the frame's real pixels while the portal announces the scaled size and refuses positions beyond it. Mapping from the frame's size plus relative motion for the rest was exact at 1, 1.25 and 2 | Reproduced |
| E-14 | A helper that reports its end before closing the session keeps the session open when its parent is killed | Reproduced, fixed in the prototype |
| E-15 | On the user's German system the prompt reads "Fernzugriff zulassen", "Diese Auswahl merken", "Freigeben" (Python `gettext`, domain `xdg-desktop-portal-gnome`, exact message ids). An earlier note of ours called two of them untranslated: wrong, it searched without the access-key underscore | Measured |
| E-16 | Pictures an agent reads are copied into its run's `working_context_media/`, and tool arguments are kept in run traces | Read |
| E-17 | GdkPixbuf is on the user's system, GstVideo's Python binding is not | Measured |
| E-18 | Prompt choices left off: remember → no token; clipboard → typing refused, also after a restore; all three reported in one answer by the prototype | Reproduced (first by the architecture reviewer) |
| E-19 | `PermissionStore.Lookup` answers without a window; a deleted permission is refused in 0.1 s | Reproduced |
| E-20 | Restoring took 0.011 to 0.018 s idle and 0.028 to 0.104 s with four busy loops per core (10 runs each) | Measured (`restore_time.py`) |
| E-21 | Shared second screen switched off (`gdctl`): the open session gives no more pictures; the next start opens no window, returns no stream, and the store entry is emptied, so it stays useless after the screen is back. With several screens Share is disabled until one is chosen | Reproduced |
| E-22 | GNOME Shell ended during a session: the session closes and `org.gnome.Shell` has left the bus, which tells it from a stop | Reproduced (SIGTERM, not a real logout) |
| E-23 | A killed helper's session is gone within 0.5 s; a top-bar stop during a command that then fails is still reported as a stop; a permission store that does not answer fails after 2 s | Reproduced |
| E-24 | Only standalone runs have a run-catalog row; a live run's `config.agentDefinitionId` covers team members too (`run-events-composition.ts:114`) | Read |
| E-25 | Cause of API-V02. The portal takes a program's app id from its systemd scope's name, when an app file of that name exists, else it is empty. A permission given as `autobyteus-managed` is refused for a program in another scope or in none. The user's app has had both kinds of scope names | Reproduced from the scope name alone (`evidence/app-id/probe.log`, 0a to 0c); scope names measured on the user's computer, read-only |
| E-26 | A program can name itself: `org.freedesktop.host.portal.Registry.Register(id, {})` as its first portal call, 2 ms. With a fixed id the permission held from every scope and from none (4 of 4). It needs `<id>.desktop` in an applications folder; a file written right before the call was always found (9 of 9, the folder new in 7 of them), also without `Exec`. The permission window looks the same: it names no app | Reproduced (`probe.log` 1 to 5, `probe2.log`) |
| E-27 | `Register` fails when the file is missing or its `Exec` names a missing program. A program that goes on after that asks under the wrong id and loses the permission; one that stops keeps it | Reproduced (`probe.log` 3, `probe2.log` 9) |
| E-28 | `Registry` came with xdg-desktop-portal 1.19.4 (15 February 2025); a race in it was fixed in 1.20.1. The user has 1.21.1 with `Registry` version 1 | Read (`NEWS.md`); measured, read-only |
| E-29 | `origin/personal` `674938a23c`, beta.4 and beta.5: contract version 5 is autobyteus-834's (role `shared-file-system`, `messageTranslations`, `turnOffWarning`). The released parser reads our package at version 5 as supported with no role | Reproduced by delivery (`evidence/delivery/DR-001-contract-version-probe.log`); code read |
| E-30 | Of all pushed branches and the local ones here, only `origin/codex/autobyteus-945-vpn-server` also uses 6 (`ownerRun`, status fields, page messages, for `private-network` only). It shares no field with ours, so either order works. It was merged on 2026-12-25 01:53 and is in beta.7; six files conflict with ours, all at the same places as before (trial merge with `17cc2d2746` and later) | Read, 2026-12-24 and 25 |

## Codebase facts (base `3060fe3960`; changes since then: E-29, E-30)
- Extension contract (`docs/modules/extensions.md`, `src/extensions/`): a server part with owner-only actions, no way to
  give agents tools or skills. Confirmed in code.
- Precedent: `provides: "computer-engine"` is a role; core owns the opt-in tools (`src/agent-tools/computers/`) and calls
  the provider's actions (`src/computers/computer-engine-role.ts`). `isApplicationRun` already tells application runs apart.
- A new role needs a new contract version, so an AutoByteus release before the extension's package and catalog entry.
- `ROLES_NEEDING_THIS_COMPUTER` makes a role unavailable on a container node.
- `extension-manager.ts` is 537 lines, over the 500-line limit: the design must not grow it.
- The browser `screenshot` tool returns a file path; agents open it with their own reader.

- `stop(ctx)` is the only call an extension gets at Off, Update, Remove and node stop (`server-part-host.ts:36-44`,
  `extension-manager.ts` `unload`), so it cannot tell Remove; a part never loaded since the start gets none.
- A tool name an older AutoByteus does not know is skipped with a warning, on both the MCP and the native runtime
  (`configured-mcp-agent-tool-source-resolver.ts:28`, `autobyteus-agent-tool-resolver.ts:152`).
- The package installer unpacks any file beside `server/index.mjs`; only the packer in autobyteus-extensions leaves others out.

## External sources
- Portal documentation, RemoteDesktop v2: `persist_mode`, single-use `restore_token`
  (https://flatpak.github.io/xdg-desktop-portal/docs/doc-org.freedesktop.portal.RemoteDesktop.html). On GNOME 50 the token stayed the same; store what `Start` returns each time.
- Naming a program to the portal: https://flatpak.github.io/xdg-desktop-portal/docs/doc-org.freedesktop.host.portal.Registry.html; versions: `NEWS.md` of flatpak/xdg-desktop-portal.
- KDE supports the same tokens, with past bugs (https://bugs.kde.org/show_bug.cgi?id=480235). Not tested.

## Unknown
- The fixed app id under real systemd scopes and over a real app update: the test desktop only has scopes we made ourselves (API-V02, API-V05).
- Several screens: not tested.
- The check on the user's desktop, and locking (AC-007).

## Supplements
`card/` (the card's states; behavior-defining), `evidence/gnome-lab/` (test desktop and probes), `evidence/results/` (outputs; the picture shows only the test desktop), `evidence/app-id/` (E-25 to E-27: probes, their change to the program, logs).
