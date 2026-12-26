# Investigation Notes: extensions say which environment they need (autobyteus-94)

## Meta

- Package identifier: `extension-environment`
- Workspace: Git, worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment`, branch `codex/autobyteus-94-extension-environment`
- Base: `origin/personal` at `a7fef927d4` (fetched again 2026-12-26: unchanged). Finalization target: `origin/personal`
- Second repository: `AutoByteus/autobyteus-extensions`, `origin/main` at `ae4dba9`; no worktree yet (the implementation makes one)
- Bootstrap: done; packages installed in the worktree, build output of `prepare:source` removed again
- Current solution revision: `SR-003`
- Authorities read (2026-12-26): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `project-documents.md`, `handoff.md`, `design-principles.md`; the project's `DESIGN.md`, `TESTING.md` (outline and the signed-list section), `RELEASE.md` (outline and extensions sections); `autobyteus-extensions`' `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `README.md`

## Request

The user's words are in `requirements-doc.md`. The Task asks to find out: what can be declared and how it is checked
before Install; what an installed extension shows; a node without a desktop.

## Findings

| # | Finding | Established by |
| --- | --- | --- |
| F-1 | Before Install the node knows only the signed catalog entry: the package's `extension.json` plus address and checksum. So a field in `extension.json` is in the entry too | `extension-description.ts:170-192`, `extension-package-installer.ts:49` |
| F-2 | One rule decides availability for the list, the Update offer and the refusal of Install and Update | `extension-availability.ts:25`; used in `extension-manager.ts:361, 402, 434` |
| F-3 | A released AutoByteus ignores the new field: it lists, installs, updates and installs again an extension that has it | Run: `evidence/prototype-results.md`, code of v1.5.21-beta.14 |
| F-4 | The user's desktop session gives the node `XDG_CURRENT_DESKTOP=ubuntu:GNOME`, `XDG_SESSION_TYPE=wayland` | Read from the running node's environment (nothing changed) |
| F-5 | `gnome-shell --version` answers without a display in 0.02-0.04 s, opens nothing | Run on GNOME 50.1 (host, container) and 46.0 (Ubuntu 24.04) |
| F-6 | KDE names itself `KDE`, Budgie 10.10 `Budgie` | Session files in Ubuntu 26.04's packages |
| F-7 | Older Budgie: `Budgie:GNOME` | Launchpad bug 2036098, a comment; not run |
| F-8 | Desktop Control needs desktop portal 1.19.4 or newer (autobyteus-60, DEC-011) and checks it when it runs | `desktop-control/server/index.mjs:644` and `desktop_bus.py check()` |
| F-9 | GNOME 48 or newer means a new enough portal on every distribution checked; only Fedora 41 with updates (GNOME 47, portal 1.20.3) would work and is refused | Repology, table below |
| F-10 | Nothing in the server or the desktop app reads the kind of desktop today | `git grep "XDG_\|gnome-shell\|os-release"` over both sources: only file locations |
| F-11 | An isolated test instance of the desktop app gets no `XDG_CURRENT_DESKTOP` or `XDG_SESSION_TYPE`; a test sets them itself | `autobyteus-web/electron/server/isolatedBaselineEnv.json` |
| F-12 | A node in Docker is told by `/.dockerenv`; there Desktop Control is refused as `container` before anything else | `runs-in-container.ts`, `extension-availability.ts:27` |
| F-13 | The checks in the extensions repository compare only fields they know: a difference in a new field between package and entry would pass | `scripts/lib/extension-package.mjs:6, 61` |
| F-15 | The Windows app's node is `linux-x64` in WSL, not a container, and gets no desktop variables. That Linux runs an Xfce desktop of its own. The desktop app knows its own Windows window: `isWindowsOwnWindow` | Architecture review MP-1; `check-archive.sh:41-46`; `windowNodeContextStore.ts:58` |
| F-16 | Asking for the desktop for each entry starts the program once per entry at the same time: 7 on the first list. My prototype hid it, its stand-in answered at once | Architecture review, `evidence/architecture-review/results.md` |
| F-17 | Outside TypeScript only `docker/wsl/check-archive.sh` calls the availability rule | `git grep` over scripts |
| F-14 | An installed Desktop Control says "Not available on this desktop." itself | `desktop-control/server/index.mjs:42, 60` |

GNOME and portal versions (Repology, 2026-12-26):

| Distribution | GNOME | Portal |
| --- | --- | --- |
| Ubuntu 24.04 / 25.04 / 25.10 / 26.04 | 46 / 48 / 49 / 50 | 1.18 / 1.20.0 / 1.20.3 / 1.21.1 |
| Debian 12 / 13 | 43 / 48.7 | 1.16 / 1.20.3 |
| Fedora 40 / 41 / 42 / 43 / 44 | 46 / 47 / 48 / 49 / 50 | 1.18 / 1.18.4, with updates 1.20.3 / 1.20 / 1.20 / 1.21 |
| openSUSE Leap 15.6, Tumbleweed | 45, 51 | 1.18, 1.22 |
| CentOS Stream 9 / 10 | 40 / 49 | 1.12 / 1.19-1.20 |
| Arch | 51 | 1.22 |

## Persisted data

None affected. `state.json` holds only on or off. The `extension.json` of an installed package is read by the same
reader; without the field it reads as before.

## Surfaces

- Structural: the extension contract (one optional field), the availability rule, the node's GraphQL list, the card.
- Content: Desktop Control's `extension.json`, the catalog entry, texts, documents.

## Supplements

| Path | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `screens/card-states.png`, `.html` | Solution Designer | The card in each case | Approved with SR-001 |
| `evidence/prototype-results.md`, `evidence/prototype/` | Solution Designer | What the contract was checked with. The code is a sketch, not the target | Evidence |

## Temporary diagnostics

The prototype ran in a scratch copy outside the repository (deleted); two throwaway containers (removed). Nothing ran
on the user's desktop.

## Unknowns And Risks

| ID | Description | Resolution |
| --- | --- | --- |
| R-1 | GNOME 48 and 49 were never run by us with Desktop Control | The portal version there is new enough; the extension's own check stays |
| R-2 | The Mac changes the extension contract at the same time | No contract version is used here. Before merging, fetch and check that both changes are kept |
