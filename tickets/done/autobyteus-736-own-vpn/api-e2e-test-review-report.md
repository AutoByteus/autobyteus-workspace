# API/E2E Test-Code Review — autobyteus-736, round 1 (API-REV-001)

## Review Round Meta

- **Entry point:** test-code review after API/E2E passed (API-REV-001, Pass, 94%). Large / High.
- **Commit:** `b603888bba` (local, not pushed) on `34552db31f`, with extensions `ad34684`.
- **Durable test changes:** two files. The rest of the commit is reports, evidence and harness files under the ticket folder.

## Durable test changes

| File | Result |
| --- | --- |
| `tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` (EXT-01b) | **Correct.** <br>• It was a stale test: it used `contractVersion: 2` as "a newer contract", and this ticket makes 2 supported. <br>• `Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1` derives "newer" from the one owner of the supported versions, so a later version bump will not make it stale again. <br>• It was the only failure in the whole server E2E run, and the rerun passes 7/7. |
| `tests/unit/remote-access/vpn-facts.test.ts` (Windows runner case) | **Correct.** <br>• The fixture is byte-identical to the captured `Get-NetRoute` output in `evidence/api-e2e/API-04-windows-get-netroute-tunnel.json.txt` (run 47938128285). <br>• It pins the real-world detail the hand-written fixture missed: WireGuard for Windows routes the subnet's broadcast address (10.77.0.255/32) through the tunnel. The test proves that a /32 does not disturb `range` (only wider routes count) or `acceptedRanges`. <br>• The placeholder MAC only marks Ethernet as a non-VPN interface. <br>• I reran the file: 13/13. |

## Evidence checked

- **The report's results:**
  - WireGuard W00–W12 and OpenVPN O01–O06 on the built package: admission without a restart, LAN refused, access code address, found and paired with `provider` and `machine: null`, VPN off and on, a different VPN, a full tunnel (W08b), container `notAvailableHere/container`;
  - the switch hold, 159/159 admitted over 80 s, rolled back at 60 s;
  - the joining switch;
  - REQ-008;
  - the macOS and Windows runners.
- **CR-001 in the field:** the Windows cold-PowerShell read of 0 routes is exactly the case CR-001 now covers. The Windows full-tunnel residual (DEC-736-06) is correctly recorded as unverified.
- **Retries:** the two transport retries (W08 `EHOSTUNREACH` after rebuilding `wg0`, O06 OpenVPN ping-restart) are transport waits, not admission answers.

## Nits (no action required)

- `vpn-facts.test.ts` L91: `const linuxVpn =(`. A space is missing after `=`.
- In the Windows case, "the LAN stays out" holds trivially, because 10.1.0.0/20 does not overlap 10.77.0.0/24. The overlap case is CR-001's own test.

## Findings

None.

## Latest Authoritative Result

- **Pass** (CRR-003). Next: `/delivery_engineer`.
- **Residuals for delivery:**
  - Windows full-tunnel recognition (DEC-736-06);
  - the official macOS WireGuard app (DEC-736-05);
  - a restart during the 60 s wait (accepted);
  - FU-736-01 (low).
- **Release on the founder's word:** the Your VPN extension's release and catalog entry (extensions `5638867`, `ad34684`).
