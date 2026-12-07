# Code Review Revision Record — autobyteus-736

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1, Full Review (IR-001; `9c6631a471`, `9d163b59b6`, `4bcf4b2e12`; extensions `5638867`) | N/A | Local Fix | CR-001 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2, Local Fix re-review (IR-002; `49c597235b`, `34552db31f`; extensions `ad34684`) | Local Fix (CRR-001) | Pass | CR-001 resolved |
| CRR-003 | `api-e2e-test-review-report.md` | Test review after API/E2E round 1 (API-REV-001; `b603888bba`) | Pass (CRR-002) | Pass | None |

### CRR-001 — Implementation Review, round 1

- **Result:** Local Fix. Large / High.
- **CR-001:** a VPN's accepted ranges subtract only routed subnets. When the routes cannot be read, a VPN whose own network covers the LAN subnet accepts the LAN. This contradicts the design's Security section, DEC-736-03 and NAS-66. My probe confirmed it.
- **Fix:** also subtract the other interfaces' own networks, from the interface entries, and add a test.
- **Sound:** everything else, including the five areas asked about (the reread fix, the hold ∪ in-use, routed pairing inside the ranges, the extra refusals, `networkKind` in GraphQL).
- **Optional:** a unique temp name for `choice.json`'s write.
- **Checks:**
  - under `env -i`: 40 files and 361 tests pass on the server; the extension tests pass 12/12;
  - no unused code in the changed source;
  - no file crosses the size limit.
- **Recipient:** `/implementation_engineer`.

### CRR-002 — Local Fix re-review (IR-002)

- **Result:** Pass. CR-001 is resolved.
- **The fix:** `describeVpns` subtracts every other interface's own network, taken from its `cidr` (the default route and its halves ignored), before the routed subnets. The LAN therefore stays out whether or not the routes are read.
- **The new test** covers unreadable routes, read routes and a full tunnel.
- **Optional note done:** a unique temp name for `choice.json` (extensions `ad34684`), with a concurrency test.
- **Docs:** NA-3, NAS-66 and `private_network.md` state the corrected rule.
- **My reruns under `env -i`:**
  - `tests/unit/remote-access`, `node-access` and `private-network`: 282/282;
  - the extension tests: 13/13.
- **Recipients:** `/api_e2e_engineer`; `/implementation_engineer` informational.

### CRR-003 — Test review after API/E2E round 1

- **Result:** Pass. Two durable test changes, both correct.
- **EXT-01b** now derives "a newer contract" from `SUPPORTED_CONTRACT_VERSIONS`. It was stale, because this ticket made version 2 supported.
- **`vpn-facts.test.ts`** gains the verbatim WireGuard for Windows `Get-NetRoute` output (the broadcast /32 through the tunnel), byte-identical to the evidence. I reran it: 13/13.
- **Nits:** one missing space; the Windows LAN assertion holds trivially.
- **Recipient:** `/delivery_engineer`.
