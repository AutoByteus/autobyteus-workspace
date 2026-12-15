# Design spec — autobyteus-843 round 1: Windows installs for the current user only; Phone Setup recognises Tailscale on Windows (UC-5)

- Revision: SR-004 resolves ARCH-REV-003 (AR-002: one owner of Tailscale's ranges and of the per-interface check; AR-003: this header). SR-003 added UC-5 (DEC-5, change 6 below). SR-002 (ARCH-REV-001 AR-001 resolved: the elevated inner run and the uninstaller walked; review implementation notes adopted).
- Basis: requirements-doc.md (REQ-1…8, AC-1…8, DEC-1…5; Approved); investigation P-1…P-7. Authorities read: design-principles.md, DESIGN.md, RELEASE.md.
- Classification: **task_size Small, architectural_risk High.** Evidence: the installer part is one NSIS include and build-script comments (no app or data change); change 6 is one server module, the network-interface classifier (plus the small reuse in `node-network-service.ts`), with unit tests and its doc; no data, API or desktop change. High because the installer part changes how every Windows copy is installed (deployment behaviour), uses installer hooks whose page and elevation order matter, and a mistake there blocks installs. Escalation trigger: a need to move all-users installs automatically (DEC-3 says no), to change the uninstaller or the installer type, or for change 6 to change the node's API, admission or what the desktop offers.

## Current path

Assisted NSIS installer (P-1): welcome → install mode ("for all users" elevates; "only for me" does not) → folder → install → finish. An update runs it with `--updated` (silent through `customInit`, 840-F4); a per-machine copy elevates itself (P-3), hence the prompt at each update (P-10, P-11).

## Changes (all in `autobyteus-web/build/windows/uninstall.nsh`, the include the build already uses; consider renaming it `installer.nsh` with the `include` line, since it is no longer only the uninstaller's; the implementer's call)

1. **`customInstallMode`** (REQ-1; keep this exact name, the template's `!ifmacrodef customInstallmode` matches it, review-verified): body wrapped in `!ifndef BUILD_UNINSTALLER` … `!endif`, so only the installer forces per-user: `StrCpy $isForceCurrentInstall "1"`. The install-mode page sets per-user and skips itself (P-3). The uninstaller keeps the template's own mode choice (REQ-6, P-6). Comment: 843, DEC-1.
2. **`customInit`** (REQ-4, REQ-5), after the existing `isUpdated` → `SetSilent silent`:
   - `${If} $hasPerMachineInstallation == "1"` `${AndIfNot} ${isUpdated}` `${AndIfNot} ${UAC_IsInnerInstance}` (the elevated inner run of an all-users update runs `.onInit` again, P-6; it must never be refused, whether or not `--updated` reaches it): a MessageBox (`MB_OK|MB_ICONINFORMATION`), then `Quit`, before any page or change. Text: "AutoByteus is installed for all users on this PC. To install it just for you, first uninstall it in Settings → Apps (choose Keep: your agents, chats and settings stay), then run this installer again." Silent runs (`/S` without `--updated`) quit the same way without the box (`IfSilent`), with a non-zero exit code (`SetErrorLevel 2` before `Quit`) so a script sees the refusal.
   - With `isUpdated`, nothing new: the update stays all-users and elevates as today (DEC-3).
3. **The folder check** (REQ-2): `customPageAfterChangeDir` adds a plain `Page custom <pre>` (not an MUI page macro: the template's pending `MUI_PAGE_CUSTOMFUNCTION_PRE instFilesPre` must stay with the instfiles page) with only a PRE function (never shown):
   - The target is a local copy of `$INSTDIR` joined as the installer will (the `AutoByteus` subfolder that `instFilesPre` adds with `StrContains` when missing; same join on the copy). `$INSTDIR` itself is not changed here.
   - Probe: remember whether the target exists; `CreateDirectory`; write and delete `.autobyteus-write-check` in it; on any error, or when the folder cannot be created: remove only what the probe created (`RMDir` without `/r`, the probe's own folder only if it did not exist before and is empty), show "AutoByteus can't install in this folder without administrator rights. Choose a folder you can change, for example D:\Program Files or D:\AutoByteus." and go back to the folder page (`SendMessage $HWNDPARENT 0x408 -1 0`, then `Abort`, nothing after it; the NSIS RelGotoPage pattern, review-accepted, proven by AC-2). On success: remove the probe file, and the probe-made folder too (the install recreates it), then `Abort` (skip the page).
   - Skipped when `isUpdated` (the folder page is skipped then too).
4. **`build.ts`:** comments only: `perMachine: false` now means "always current user" (with `customInstallMode`); the other NSIS options stay (`oneClick: false`, `allowToChangeInstallationDirectory: true`). macOS and Linux unchanged (REQ-7).
5. **Release notes** for the beta: the line in requirements-doc.md (DEC-2), under the beta's user-action section (RELEASE.md "Beta notes with a user action").

Not changed: the app and updater (840's `quitAndInstall(true, true)` stays), `customUnInstall`, the WSL layer.

6. **Tailscale recognition (UC-5, REQ-8; server).** `autobyteus-server-ts/src/remote-access/services/network-interface-classifier.ts`:
   - One owner of the per-interface check (AR-002): the classifier exports `tailscaleRangeAddressesOf(entries, interfaceName)`, which returns that interface's addresses (`%zone` stripped) inside `createIpNetworkSet(TAILSCALE_NETWORKS)` from `src/node-access/domain/ip-network.ts`, the existing owner of Tailscale's ranges (`100.64.0.0/10`, `fd7a:115c:a1e0::/48`). `node-network-service.ts`'s `tailscaleInterfaceAddresses` becomes a call to it (find the interface of the Tailscale address, then this), and its local `tailscaleNetworks` set goes. `ip-address-ranges.ts` is not changed. The Tailscale-IPv6 mark is "`tailscaleRangeAddressesOf` for the address's interface contains an IPv6 address". The new import (classifier → `node-access/domain/ip-network.ts`, which imports only `node:net`) adds no cycle. The older second owner of the IPv4 range (`isIpv4TailscaleRange`) stays, FU-843-03.
   - `listTailscaleRangeTunnelAddresses` returns every considered `100.64/10` address (with or without a hardware address), so each gets its one reverse lookup (1 s timeout, read-only, as today). Carrier-grade NAT users get at most one extra lookup per such address.
   - In `classifyInterfaces`, a `100.64/10` address is Tailscale when the interface name starts with `tailscale`, or the interface has Tailscale's IPv6, or its reverse name ends in `.ts.net`. Otherwise: with a hardware address it is excluded (carrier-grade NAT, as today); without one it goes to the local network (as today). `dnsName` stays the `.ts.net` name or `null`.
   - Rule list comments here and in `autobyteus-server-ts/docs/features/remote_access.md` updated (rules 1 and 2).
   - Unit tests in the existing `network-interface-classifier.test.ts` (and `node-network-service.test.ts` for the lookup list), the AC-8 shapes.
   - No change to the desktop, the Tailscale Serve command, IPv6 offering (still IPv4 only), or NAT-mode WSL (`tailscale: null` stays there).

## Walk

- Fresh install (UC-1): `.onInit` → `initMultiUser` (no copy) → `customInit` (nothing) → mode page PRE forces per-user → folder page → check page → install per-user; no elevation anywhere.
- Per-user update (UC-2): `--updated` → silent; `initMultiUser` finds HKCU → per-user; pages skipped; install; `--force-run` reopens.
- All-users copy, update (UC-3): `--updated` → silent; `initMultiUser` finds HKLM → per-machine; `customInit` leaves it; the install section elevates (prompt) as today.
- All-users copy, installer run by hand (UC-3): `customInit` refuses before any page; nothing changed. After uninstall (Keep), HKLM is gone → fresh-install path; data in `%APPDATA%` and the WSL distribution (HKCU) are untouched by Keep (792 step 8).
- All-users copy, update, the elevated inner run (UC-3; P-6): the outer run asks Windows (the prompt) and starts itself elevated; the inner run's `.onInit` runs `initMultiUser` (inner and admin: continues) then `customInit`: the refusal is skipped by `UAC_IsInnerInstance`, whatever arguments reach it; the inner run's install-mode page is not reached by the force (the template's own inner-instance branch picks per-machine first, multiUserUi.nsh l.32) and it installs per-machine as today.
- Uninstall (UC-4): the uninstaller is built without the force (`BUILD_UNINSTALLER`), so it behaves as today in every case: a per-user copy uninstalls with no elevation; an all-users copy from Settings → Apps (HKLM UninstallString with `/allusers`) elevates; `Uninstall AutoByteus.exe` started by hand on an all-users copy that has updated to this build chooses per-machine as today.

- UC-5 (mirrored WSL, Tailscale on): the node reads `eth2` (`100.94.167.5`, hardware address, Tailscale IPv6) → confirmed Tailscale with `dnsName` → Phone Setup's Tailscale way is offered; the desktop then checks `http://100.94.167.5:<port>/rest/remote-access/status` as for any way. Carrier-grade NAT on a Mac/Linux node (hardware address, no Tailscale IPv6, ISP reverse name) → excluded as today. NetBird or another `100.64/10` VPN without the marks → as today.

## Tests (API/E2E on the isolated Windows runners, as in 840)

- AC-1: fresh interactive install driven on the runner (pages listed; no install-mode page), HKCU entry only, no consent.exe/elevation (process watch).
- AC-2: folder `D:\Program Files\AutoByteus` (or a runner drive's user-writable equivalent) installs; `C:\Program Files\AutoByteus` shows the refusal and returns to the folder page; no `.autobyteus-write-check` or probe folder left.
- AC-3: per-user install of build N updated to build N+1 through the app's update path: no elevation, app reopens.
- AC-4: all-users install of the released stable v1.5.17 (its installer, "for all users") updated to the new build through the app: the elevated inner run installs (new version in HKLM and on disk, app reopens), stays HKLM, data kept.
- AC-5: interactive run of the new installer over that all-users copy: the text, quit, HKLM and files unchanged; then uninstall (Keep) and install: per-user, opens with the data.
- AC-6: per-user uninstall with no elevation; the all-users copy from AC-4 (updated to the new build) uninstalled from Settings → Apps elevates and removes the HKLM entry and files; Keep/Remove tests from 792/840 unchanged.
- AC-2 also: after a refusal, the installer is back on the folder page with no install started (no files in the target, no registry entry), and no probe file or probe folder left. A refused silent run exits non-zero (AC-5).
- AC-7: a diff of the build config for mac and linux.
- The founder's PC: nothing installed or changed there without his word (his copy is all-users; switching it is his choice, DEC-3).

- AC-8: unit tests (above) in the server suite. Not provable without a tailnet (no keys on runners): a phone reaching the node over Tailscale through the Windows/Hyper-V firewall; the founder can see the Tailscale way light up on his PC after the beta, and a phone check there needs his word.

## Change scope

Modifies `autobyteus-web/build/windows/uninstall.nsh` (or renamed), `autobyteus-web/build/scripts/build.ts` (comments, and the `include` path if renamed), any build-config test, and the beta's release notes. Leaves alone: the app, the updater, the uninstaller's Keep/Remove, the other 843 rows. Also modifies (SR-003/SR-004) `autobyteus-server-ts/src/remote-access/services/network-interface-classifier.ts`, `node-network-service.ts` (reuse only), their tests and `autobyteus-server-ts/docs/features/remote_access.md`. Follow-ups: FU-843-01 now in scope (DEC-5); FU-843-02 (implementation), FU-843-03 (architecture review: the IPv4 Tailscale range's two owners).
