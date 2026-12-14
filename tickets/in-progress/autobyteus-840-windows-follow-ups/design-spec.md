# Design spec — autobyteus-840, part 1 (FU-792-14: "Restart now")

- Basis: requirements-doc.md part 1 (Approved), investigation P-1…P-3. Authorities read: as in the investigation notes, DESIGN.md.
- Classification: **task_size Small, architectural_risk Low.** Evidence: two Electron files and one component, no contract or data change, the cause measured (P-1). Escalation trigger: any change to C-W5's message shape or to the setup's step order.

## Current path and cause

`WindowsFirstStartView.vue` "Restart now" → `windowsSetupStore.act('restartNow')` → IPC `windows-setup:act` → `WindowsSetup.act` (`windowsSetup.ts:139-141`) → `WslHost.run('shutdown.exe', ['/r','/t','0'])` → `execFile` with `environment()` (`wslHost.ts:13-20`), which lacks `COMPUTERNAME` → exit 203 → the rejection reaches the renderer as "Error invoking remote method".

## Changes

1. **`autobyteus-web/electron/windows/wslHost.ts` `environment()`:** add `COMPUTERNAME` from `process.env`, with a comment: `shutdown.exe` exits 203 without it (P-1). It is not added to `WSLENV`, so the Linux does not get it. Owner unchanged: `WslHost` is the only place Windows programs are started.
2. **`autobyteus-web/electron/windows/windowsSetup.ts` `act('restartNow')`:** catch a failed restart call. Log it, keep `RESTART_PENDING`, and set its `failure.detail` to the command's error text (the existing `{ code, detail }` shape of `WindowsSetupState.failure`; C-W5 unchanged). `act` then returns the state instead of throwing. A repeated click retries.
3. **`autobyteus-web/components/windowsSetup/WindowsFirstStartView.vue`:** under `RESTART_PENDING`, when `failure.detail` is set, show `windowsFirstStart.restartFailed` above the buttons and a Copy details button (the existing `emit('copy', failure.detail)` pattern of the same screen). Restart now and Later stay.
4. **`localization/messages/{en,zh-CN}/windowsSetup.ts`:** `windowsFirstStart.restartFailed`: "Windows did not restart. Restart your PC from the Start menu; AutoByteus continues after you sign in." / "Windows 未能重新启动。请从“开始”菜单重新启动电脑；登录后 AutoByteus 会继续。" (DEC-2).

## Tests

- `wslHost.spec.ts`: `run`'s environment carries `COMPUTERNAME` (and still no `WSLENV` entry for it).
- `windowsSetup.spec.ts`: `restartNow` while `RESTART_PENDING` calls `shutdown.exe /r /t 0`; a rejected call does not throw, keeps `RESTART_PENDING` and sets `detail`; outside `RESTART_PENDING` nothing runs (existing).
- A component test of the view: the line and Copy details appear only with `detail`.
- On a real Windows PC (API/E2E, AC-1): `WslHost.run('shutdown.exe', ['/r','/t','600'])` from the built Electron main code in the user's unelevated session returns 0, then `shutdown /a`; the full click-and-restart is checked in the next beta's first start with WSL off (FU-792-11's step 2).

## Change scope

Modifies only the four files above and their tests. Leaves alone: the RunOnce entry, the WSL install step, the other setup steps, `windows-setup:act`'s contract. Follow-ups: none new.
