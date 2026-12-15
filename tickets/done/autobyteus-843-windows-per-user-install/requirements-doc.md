# Requirements — autobyteus-843 round 1: Windows installs for the current user only (FU-840-05), then one beta

- Status: **Approved** by the founder's direction (DEC-1…DEC-5), 2026-12-15 (DEC-5 added UC-5 in SR-003).
- Requested by: `/project_task_manager` (Task autobyteus-843, Project project_a1377344-25db-482a-97cc-ecfdb0fb495a), on the founder's word.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install`, branch `codex/autobyteus-843-windows-per-user-install`, base `origin/personal` `940936fd26`; finalization target `personal`; then one beta (DEC-4).
- Current solution revision: SR-003. Other rows of the 843 bundle are not started.

## Use cases and requirements

| ID | Use case / requirement | Acceptance |
| --- | --- | --- |
| UC-1 | A Windows user installs AutoByteus for the first time | — |
| REQ-1 | The installer never asks "for all users or only for me"; it always installs for the person running it (HKCU registration, no administrator rights, no Windows permission prompt) | AC-1: on a Windows runner, a fresh interactive install shows no install-mode page, registers under HKCU only, and raises no elevation (no consent.exe) |
| REQ-2 | The install folder can still be chosen (people put it on D: or E:, often `D:\Program Files`). Before installing, the installer checks that the person can write the chosen folder; if not (for example `C:\Program Files`), it says so in plain words and goes back to the folder page; nothing is installed or left behind | AC-2: `D:\Program Files\AutoByteus` (or another user-writable folder) installs without a prompt; `C:\Program Files\AutoByteus` is refused with the text and the folder page returns; no test file or folder stays |
| UC-2 | A per-user install updates (automatic or "Restart to update") | — |
| REQ-3 | The update installs silently into the same folder and reopens AutoByteus, with no Windows permission prompt, also unattended | AC-3: runner: per-user install updated to the next build with no consent.exe, app reopened on the new version (as 840's API-840-12 per-user row) |
| UC-3 | A PC that already has AutoByteus installed for all users (any version up to v1.5.17) | — |
| REQ-4 | Its updates keep working as today (one Windows permission prompt each; DEC-3: no automatic move) | AC-4: runner: an all-users install of the previous build updates to the new one as all-users, data kept |
| REQ-5 | Running the new installer by hand over an all-users install stops before changing anything and tells the person to uninstall once, choosing Keep, and run it again; two copies never exist | AC-5: runner: interactive run over an all-users install shows the text and quits; HKLM entry and files unchanged; after uninstall (Keep) the install goes in per-user and opens with the data |
| UC-4 | A user uninstalls | — |
| REQ-6 | Uninstall is unchanged (Keep is the default; Remove removes Your AutoByteus), and a per-user uninstall needs no permission | AC-6: runner: per-user uninstall, no consent.exe; 840's Keep/Remove tests pass unchanged |
| REQ-7 | macOS and Linux builds are unchanged | AC-7: their build config is byte-identical |
| UC-5 | A Windows user with Tailscale on opens Nodes › Phone Setup for the PC's own node (WSL mirrored networking) | — |
| REQ-8 | Phone Setup recognises the PC's Tailscale address and offers the Tailscale way, for any tailnet, address or device name, and does not take another network (carrier-grade NAT, another VPN in `100.64/10`) for Tailscale. Tailscale is confirmed by Tailscale's own marks: the interface's name, Tailscale's fixed IPv6 range `fd7a:115c:a1e0::/48` on the same interface, or a reverse name ending in `.ts.net`; a hardware address no longer rules it out | AC-8: unit tests: the founder's mirrored shape (`eth2`, hardware address, `100.94.167.5`, `fd7a:115c:a1e0::8829:a706`, reverse name `…ts.net`) → Tailscale; same with no IPv6 but the `.ts.net` name → Tailscale; same with the IPv6 only (no name) → Tailscale; a `100.64/10` address with a hardware address and neither mark (carrier-grade NAT) → excluded as today; macOS/Linux shapes unchanged, including a network that supplies the marks itself (a hardware-address interface outside mirrored WSL, or a non-single-address lease in mirrored WSL) → not Tailscale, and admission does not let that network's clients in without the owner's allowance. On a mirrored-WSL Windows runner (no tailnet): the node starts and reports as before |

Scope guardrail: only the Windows installer's install mode, its folder check and the refusal over an all-users install, the Tailscale recognition of UC-5 (DEC-5), plus the release-notes lines. Not in scope: moving all-users installs automatically (DEC-3), the uninstaller's leftovers (FU-840-12), the other 843 rows.

What this settles from the bundle: FU-840-05 for every per-user install (no prompt, so an unattended update completes); FU-840-04 (a declined prompt leaves AutoByteus closed) for per-user installs, as there is no prompt; FU-840-10 (a prompt before the installer's first page) is expected to go with the per-user path, to confirm by AC-1; FU-840-12 is not settled. All-users installs keep FU-840-04/05 until their owner switches once.

## Release-notes line (DEC-2)

"Windows: AutoByteus now always installs just for you, so updates no longer ask Windows for permission. You can still choose the folder, for example on D: or E:. If you installed it for all users, uninstall it once (choose Keep: your agents, chats and settings stay) and install this version."

Second line (DEC-5, under the fixes): "Windows: Phone Setup now finds Tailscale when it is on (it was greyed out)."

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| DEC-1 | Always install for the individual user; no "for all users" choice | Founder 2026-12-15 (via PM): "it's better that just it doesn't ask like to install for all user or personal always install for individual user"; replaces 840 DEC-11 | Decided |
| DEC-2 | Keep the folder choice, with a writability check before installing | Founder 2026-12-15: "it's still allow you to choose where they want to install right"; "normally they were installed in a d in a t or e program files folder". P-2: `D:\Program Files` is writable by signed-in users on his PC; `C:\Program Files` is not | Decided |
| DEC-3 | Existing all-users installs are not moved automatically; they switch once by uninstall (Keep) and reinstall; the release notes say so | Founder 2026-12-15: "No worry the users" (after options A/B; Solution Designer's reading: A, the recommended one) | Decided |
| DEC-5 | Fix FU-843-01 (Tailscale greyed in Phone Setup on Windows) in this ticket and this beta; confirm Tailscale by its own marks (fixed IPv6 range, `.ts.net` name, interface name), not by the absence of a hardware address | Founder 2026-12-15, asked directly: "Is it a possible to fix this back on in this in the current ticket" and that it must work for other users' Tailscale addresses and devices without affecting others; mark choice by the Solution Designer (P-7) | Decided |
| DEC-6 | A network that hands out marks itself must not become Tailscale: a hardware-address `100.64/10` interface counts only in the Windows app's mirrored WSL and only as a single address (`/32`); the remaining case (a deliberately crafted hostile network on Windows) is accepted as low risk; the founder is told in plain words and can ask for stricter | Solution Designer 2026-12-15, from CRR-002 CR-2 (options a+b); within REQ-8 as approved | Decided |
| DEC-4 | When done, cut one beta from the latest origin/personal in this Task (the next version's first beta; note 2026-12-15: `v1.5.18-beta.1` was tagged at 09:11 UTC by another ticket, so this one is the next free number, likely `v1.5.18-beta.2`, delivery confirms from the tags); before tagging, tell the PM and the founder in one plain line what rides along since v1.5.17 and what an existing install sees; waivers only in his own words; no stable | Founder 2026-12-15 (via PM): "after that deploy after this ticket is done right deploy another beta version just in this ticket this ticket should have the requirement for deploy as well" | Decided |
