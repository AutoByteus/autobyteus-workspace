# J-1 — Isolated Desktop Instance, Phone Setup "Same Wi-Fi or LAN" (AC-003, BEH-001, ASM-001)

- Command/steps: `pnpm --silent isolated-app start --build` (worktree build), then a ticket-owned temporary
  Playwright-core CDP probe (`/tmp/ae2e-ac003-probe.cjs`, not committed — disposable automation, not durable
  coverage) driving the real renderer: navigate to `#/nodes?nodeTab=phoneSetup`, turn Phone access on
  (`phone-access-switch`), select the "Same Wi-Fi or LAN" tab (`phone-tab-local_network`), read the rendered
  status/button, screenshot, then `pnpm --silent isolated-app stop <instanceId>`.
- Commit: `a66694222c` (HEAD; unchanged production code since `4fd17ba4e0`)
- Environment: macOS (Darwin 25.6.0), Node 22.23.3, isolated AutoByteus instance built from this worktree
  (`electron-dist/mac-arm64`), instance `iso-61171-27ae`, own fresh data root
  `…/autobyteus-isolated-root-3HkE4Q` (`ownsDataRoot: true`), own ports (control `61171`, server `61172`).
  This computer's real Wi-Fi interface (`192.168.2.92`) and Tailscale interface (`100.65.37.54`) — no network
  configuration was changed. The installed `/Applications/AutoByteus.app` and the user's own running
  instance/Tailscale session were never touched (confirmed: only the isolated instance's own PID/ports/data
  root were started and stopped).
- Date: 2026-12-05
- Case ID: J-1

## Precondition confirmed

`…/autobyteus-isolated-root-3HkE4Q/server-data/remote-access/` held only `node-identity.json` before the
check and `node-identity.json` + `settings.json` (the Phone-access-on toggle) after — **no**
`allowed-local-networks.json` at any point. The Wi-Fi network was genuinely never allowed throughout the run.

## Server listening (confirms the real embedded server, not a mock)

```
Server listening at http://127.0.0.1:61172
Server listening at http://192.168.2.92:61172
Server listening at http://100.65.37.54:61172
Server listening on 0.0.0.0:61172
```

## Result (`evidence/J-1/J-1-result.json`, screenshot `evidence/J-1/J-1-phone-setup-local-network.png`)

- `statusText`: `"This computer is on a Wi-Fi or LAN network."` — the exact `ready` wording the requirements
  doc's AC-003 names (`settings.components.settings.phone.status.local_network.ready`).
- `buttonText`: `"Allow and show QR code"` — the exact wording AC-003 names
  (`settings.components.settings.phone.button.allowAndShowQr`), enabled (`buttonDisabled: false`).
- `wifiQuestionVisible: true` — the "Allow phones on this network?" box is shown (consistent with `ready`
  and the network not yet allowed): `settings.components.settings.phone.wifi.questionTitle`.
- The status and button only render this way when `phoneAccessStore.readiness.local_network.ready` is
  `true`, which requires a real `GET http://192.168.2.92:61172/rest/remote-access/status` from the renderer's
  own Chromium network stack to have answered `200` with this node's own ID (`phoneAccessStore.ts`
  `checkAddresses`/`readinessFromChecks` — read during coverage investigation). This is the real self-connection
  ASM-001 asked to confirm: the Chromium renderer's own `fetch`, not Node's `fetch` (P-1) and not a curl
  (IMP-05).

## Look for

`"statusText": "This computer is on a Wi-Fi or LAN network."` and `"buttonText": "Allow and show QR code"` in
`evidence/J-1/J-1-result.json`; the green "This computer is on a Wi-Fi or LAN network." line and the enabled
blue "Allow and show QR code" button in `evidence/J-1/J-1-phone-setup-local-network.png`.

## Cleanup

`pnpm --silent isolated-app stop iso-61171-27ae` → `wasRunning: true`, `dataRootRemoved: true`,
`controlPortReleased: true`, `serverPortReleased: true`; `isolated-app list` afterward shows no instances.
The temporary probe script (`/tmp/ae2e-ac003-probe.cjs`) and temp HOME directories used for the server E2E
runs are outside the repository and are not part of durable coverage.
