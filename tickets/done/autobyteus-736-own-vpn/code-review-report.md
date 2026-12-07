# Code Review Report — autobyteus-736 (Your VPN, the provider switch)

## Round 2 (CRR-002): Local Fix re-review — Pass

- **Reviewed:** IR-002: `49c597235b` (fix and test), `34552db31f` (docs and evidence); extensions `ad34684`.
- **CR-001 is resolved.**
  - `describeVpns` builds `interfaceNetworks` from every entry's `cidr`, ignoring the default route and its halves. `describeVpn` subtracts the other interfaces' own networks and then the subnets routed through other interfaces.
  - The LAN stays out of `acceptedRanges` with routes read or unreadable, and also for a full tunnel.
  - The extra holes only narrow admission: loopback, Docker bridges and a second VPN are subtracted too, which is correct.
- **The new test** (`vpn-facts.test.ts`, "CR-001 NAS-66 …") covers my probe's setup: unreadable routes, read routes, and a full tunnel without routes.
- **The optional note is done:** `writeChoice` writes through `choice.json.<randomUUID>.tmp`, and a test runs eight concurrent status reads after a renumber.
- **Docs:** NA-3, NAS-66 and `private_network.md` now state the rule as it is enforced.
- **My reruns, under `env -i`:**
  - server `tests/unit/remote-access`, `tests/unit/node-access` and `tests/unit/private-network`: 282/282;
  - the extension tests: 13/13.
- **Latest Authoritative Result:** **Pass**. Next: `/api_e2e_engineer`.

---

# Round 1 (CRR-001)

## Review Round Meta

- Entry point: Implementation Review (IR-001). Full review. Large / High, confirmed.
- AutoByteus: branch `codex/autobyteus-736-own-vpn`, base `4bc91e634e`.
  - `9c6631a471`: code, web and docs;
  - `9d163b59b6`: test-only fixes;
  - `4bcf4b2e12`: handoff and evidence.
- Extensions: `5638867` on `origin/main` `7df8b5c` (worktree `autobyteus-736-extensions`).
- Nothing is pushed.
- Authority: requirements (Approved 2026-12-07), design spec SR-001/SR-002, ARCH-REV-002 Pass, the UI/UX spec own-vpn-736.

## Production paths traced

| Path | Result |
| --- | --- |
| VPN facts (`vpn-facts.ts`, `vpn-routes.ts`, `ipv4-networks.ts`) | **Correct when routes are read** (see CR-001 for when they are not). <br>• A VPN is a private IPv4 address with no hardware address (the classifier's rule, now shared). <br>• `range` = the interface's own network, else the single private route through it. <br>• `acceptedRanges` = the private part of the own network and of the routed networks; a full tunnel (default route or both halves) gets the private ranges. Every subnet routed through another interface is then subtracted. <br>• Never public, never `0.0.0.0/0`. <br>• Parsers: macOS short forms, Linux `ip route show table all` (wg-quick's table, non-sending types dropped) with `/proc` as the fallback, and Windows JSON. |
| Admission (C-3, DS-2) | **Correct.** <br>• `vpnNetwork` joins the snapshot: IPv4 only, prefix > 0, malformed ranges dropped. <br>• A routed source that cannot answer gives `null` (fail closed); the other facts still count. <br>• The ranges come from core's facts for the VPN whose address the extension names (`vpnInUse`), never from the extension. |
| `NetworkAdmission` reread (`changedWhileReading`) | **Correct and needed.** A change that arrives while a read is running is coalesced into that read, which may already have its facts. The flag makes `finally` read again, so the switch's hold release is never lost. Only change signals set it: the timer and the refusal refresh do not. |
| Role (C-2, C-2a) | **Correct.** <br>• `kindOf` comes from the installed package's description. <br>• `useNetwork` checks the address against core's VPNs (`VPN_NOT_CONNECTED`) before the extension does. <br>• `vpnOverview` follows the design order: container → not routed → in use → changed → off → offer → none. It never throws. <br>• `overview()` asks for machines only when the status names one. |
| Provider switch (C-6) | **Correct.** <br>• Validation happens before anything changes. Two concurrent `start` calls: the second is refused after its own validation. <br>• Hold: the old routed provider's in-use ranges, raised to admission before it is turned off. <br>• Off/on, then `useNetwork` (routed) or a bounded poll for `joined` (overlay). <br>• Ready → visibility off. Not ready, or any error → the target off and the old provider on (a routed one with its kept choice). <br>• The hold is released and admission re-read on both outcomes; `lastSwitch` is kept. <br>• The three extra refusals are sound refinements of "refused before any change": `EXTENSION_NOT_INSTALLED`, `PROVIDER_ALREADY_ON`, `PROVIDER_SWITCH_RUNNING`. |
| Hold ∪ in-use (`setVpnAdmissionSource`) | **Correct.** During a switch, admission accepts the held ranges plus whatever the provider now on has in use (deduplicated). Admission is never narrower than either side. |
| Responder, scanner, Found (DS-3) | **Correct.** <br>• "Visible on my VPN" reuses `PRIVATE_NETWORK_VISIBLE` and answers only a caller whose socket address is inside the in-use accepted ranges. <br>• The scanner covers ≤ /24 on 29695 and 8000, leaves out its own address, uses 1.5 s per address, sends nothing secret (`{}`), and lists each node once. <br>• `tooLarge` / `rangeUnknown` come with no nodes. |
| Peers (C-4, DS-4) | **Correct.** <br>• The directory accepts a provider alone and still refuses a machine without one. <br>• The connector reaches a provider-alone row directly only while that provider is on and is routed: "`<name>` is not on" otherwise, and unavailable for an overlay provider-alone row. <br>• Pairing records the routed provider only for an address inside the in-use accepted ranges. That keeps a LAN or plain-address pair plain, which is the right call. <br>• The NAS-47 verifier admits a provider-alone peer only with no network caller (`record.machine === null`). |
| Access code (DS-6) | **Correct.** It uses the VPN address only when the node listens on it, after the overlay address and the container check. |
| Contract v2, container, REQ-008 | **Correct.** <br>• Versions 1 and 2 are both supported. `networkKind` is read only with the role; `needsHostNetwork` makes a container node show `notAvailableHere/container` and refuse install. <br>• `ctx.hostNetwork` is given only to a routed `private-network` package. <br>• `onRemoved` fires after the remove completes. The composition then turns visibility off and re-reads admission only when the removed package was a routed provider that was on. |
| REST / GraphQL (C-5) | **Correct.** <br>• The routes sit under the owner prefix `/rest/private-network/`. GraphQL uses `requireOwner`. <br>• Refusals are 409 with their code; a started switch is 202. <br>• The item's `networkKind` in GraphQL is a reasonable addition: the web finds the routed provider by kind, not id (737 REQ-014). |
| Web | **Correct.** <br>• `ownVpnStore` maps the server states and calls REST the same way as `thisNodeAccessStore`. It reads the outcome as the first `lastSwitch` whose `at` differs from the one before the POST (no clock comparison). A lost connection counts as "the node finishes it". <br>• `ProviderSwitchDialog` lists changes per UIS-005, including the window-on-old-network warning. <br>• The texts are from the design repository. |
| Your VPN package (`5638867`) | **Correct.** <br>• v2, routed, `needsHostNetwork`. <br>• `choice.json` stores a range, or an address when the range is unknown, with `last`. `status` is classified from core's `vpns()` only. <br>• `useNetwork` checks the address against core's VPNs. `stopUsing` removes the choice. <br>• The pack checks now require v2 for `networkKind` and `needsHostNetwork`. |

## Findings

### CR-001 — Local Fix (implementation): the "never the LAN" rule depends on the routes being read

- **Where:** `autobyteus-server-ts/src/remote-access/services/vpn-facts.ts` `describeVpn` (`holes`), with `vpn-routes.ts` `readIpv4Routes`. That function returns `[]` on any failure or timeout (2 s for netstat and ip; 6 s for PowerShell).
- **What:** the subnets subtracted from a VPN's accepted ranges come only from the routing table. When the routes cannot be read, nothing is subtracted, so a VPN whose own interface network covers the LAN subnet accepts the LAN.
- **Evidence:** I ran `describeVpns` in a scratch test, since removed:
  - Setup: `en0` 10.0.1.5/24 with a hardware address, and `utun4` 10.0.200.2/16 without one.
  - With routes, `acceptedRanges` is the /16 minus 10.0.1.0/24. Correct.
  - With `[]` routes, `acceptedRanges` is `["10.0.0.0/16"]`. A device on the Wi-Fi at 10.0.1.20 is admitted through Your VPN.
- **Why it matters:**
  - The design's Security section says "LAN subnets and public addresses are never accepted through Your VPN". DEC-736-03 says "never the home LAN". NAS-66 states the same, and the design's escalation trigger names exactly this.
  - Windows route reading is unproven. A cold PowerShell start can take several seconds, so on Windows "routes unreadable" is a realistic state, not just a theoretical one.
  - A credential is still required, so this widens network admission only. It is still the security boundary this ticket promises.
- **Fix (small, same owner):** also subtract every other interface's own network, from the `entries` `describeVpns` already has (each considered IPv4 entry on another interface, from its `cidr`). That holds without any child process, and the routes stay as the second source for subnets that exist only as routes.
- **Test:** add a case to `tests/unit/remote-access/vpn-facts.test.ts` with an overlapping VPN and LAN and `[]` routes, asserting that the LAN subnet is not accepted.
- **Classification:** implementation-owned Local Fix. The design's rule stands; only its implementation depends on one source.

## Candidate findings not promoted

- **Your VPN's `writeChoice` temp name (`choice.json.<pid>.tmp`), Hold.**
  - The problem: two `status` reads at once, right after the VPN's interface or address changed (e.g. `utun` renumbering), both write the same temp file. One `rename` can then fail with ENOENT. That `status` fails, and the admission read in progress drops the VPN until the next refresh (≤ 5 s after a refused client).
  - Why it is not promoted: this is transient and narrow.
  - Suggested fix: a unique temp name (pid + a counter or random suffix).
  - Optional; it can go with CR-001.
- **The server's description reader accepts `networkKind` on a contract-1 package (Rejected).** The signed packages are built by the pack checks, which now refuse that.
- **The POST being lost before the 202 when the window is on the old overlay (Rejected).** `start()` answers right after validating, before the old provider is turned off.
- **The restart during the 60 s wait (Rejected as a finding).** It is the accepted residual from ARCH-REV-002.

## Checks I ran

- Under `env -i`, with HOME and TMPDIR in a scratch folder:
  - server vitest on `tests/unit/remote-access`, `tests/unit/private-network`, `tests/unit/node-access`, `tests/unit/extensions`, and the connector, directory and pairing tests: **40 files, 361 tests, all pass**;
  - the extension's `tests/private-network-own-vpn.test.mjs`: **12/12**.
- Unused code: `tsc --noUnusedLocals --noUnusedParameters --rootDir .` finds nothing in any changed source file. It reports two unused `os` imports in test files; both are already on the base.
- Size, in effective lines: `extension-manager.ts` 471 and `peer-client.ts` as on the base. No changed source file crosses 500.
- The CR-001 probe above.
- I reused the implementer's IMP-01…IMP-12: the whole server unit and integration suites, the whole web suite, both typechecks, guards, the layout probe 60/60, and the extensions repository 36/36.
- I read no keys or `~/.autobyteus`. No Docker, no network, no push.

## Nits (no action required)

- `role.useNetwork` and the extension's `useNetwork` both call `changed()`. The second read is harmless.
- FU-736-01 (no standby line on the extension's page) is correctly a contract question for later.

## Latest Authoritative Result

- **Local Fix** (CRR-001): CR-001. Next: `/implementation_engineer`.
- Everything else reviewed is sound, including the five areas the implementer asked about:
  - the reread fix;
  - the hold ∪ in-use;
  - pairing only inside the accepted ranges;
  - the three extra refusals;
  - `networkKind` in GraphQL.
- A re-review of the fix is proportionate: `vpn-facts.ts` and its test.
