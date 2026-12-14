# Investigation notes — autobyteus-840

Authorities read: solution-designer skill and its references (this session), DESIGN.md, TESTING.md (792), the 792 design spec (DS-B1, B.12 item 6, C-W5 `windows-setup:act`).

| ID | Probe / source | Observation | Meaning |
| --- | --- | --- | --- |
| P-1 | Founder's PC, unelevated in his session (evidence/P-1-shutdown-probe.*): `shutdown.exe /r /t 600` with `WslHost`'s reduced environment, with the full environment, and with the reduced one plus each of 18 variables; each attempt aborted | Reduced: exit 203 "The system could not find the environment option that was entered." Full: 0. Reduced + `COMPUTERNAME`: 0; + any other single variable: 203. No restart event from the app's click | **`shutdown.exe` needs `COMPUTERNAME`**, which `wslHost.ts` `environment()` drops. That is FU-792-14's cause. Privileges are not the cause (unelevated works with the full environment) |
| P-2 | Code: `windowsSetup.ts:139-141` `act('restartNow')` → `host.run('shutdown.exe', ['/r','/t','0'])`; `wslHost.ts:13-20,42-47` `run` uses `execFile` with `environment()`; the error propagates through `windows-setup:act` to the renderer (`windowsSetupStore.act`, unhandled) | The failure surfaces as Electron's "Error invoking remote method 'windows-setup:act'" | The screen needs a handled failure (REQ-2) |
| P-3 | Other users of `environment()`: `wsl.exe` (all calls), `reg.exe`, `powershell.exe` | They work today (792's PC runs) | Adding `COMPUTERNAME` changes nothing for them; it is not forwarded into the Linux (not in `WSLENV`) |
