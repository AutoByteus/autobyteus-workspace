# Handoff Summary — autobyteus-736: "Your VPN" and the provider switch

- Classification: `Large` / `High`; route: architecture review → implementation → code review → API/E2E → test-code review → delivery.
- Integration: both branches were already current (`origin/personal` @ `4bc91e634e`; extensions `main` @ `7df8b5c`). No merge of new base commits, nothing rerun.

## What is delivered

- A node can use the VPN its computer is on (WireGuard, OpenVPN and other routed VPNs) as its private network: one "Use this network", admitted at once, visible and found on the VPN, access codes carry the VPN address, pairs record "Your VPN".
- One-step switching between installed network providers, with the old network held up to 60 s and rollback.
- Extension contract version 2 and the `private-network-own-vpn` 1.0.0 package (extensions repository).
- Not released: the app, the extension package and its catalog entry each wait for the founder's word. The extension is merged but not in `catalog.json`, so no installed AutoByteus can see it.

## Verification (delivery's judgement)

Sufficient. Every requirement REQ-001…008 and the full-tunnel / never-the-LAN rule is proven on the built server with the real extension on real WireGuard and OpenVPN networks, and the route readers on real macOS and Windows runners. Details and the evidence opened: `release-deployment-report.md`.

## Not proven

| What | Status |
| --- | --- |
| Full-tunnel recognition on Windows | accepted unverified, DEC-736-06 (see the note in the report). From the code: if it is not recognised, the node accepts less (possibly nobody), never more |
| The official macOS WireGuard app (tested with `wireguard-go`) | untested scope, DEC-736-05 |
| A switch between the real Tailscale extension and Your VPN | not run; the overlay side was a stand-in provider with the same contract |
| A node restart during the 60 s wait | accepted residual (architecture review): the hold and the result are lost |
| Phones over a VPN | out of scope; admission would let them in with their credential |

## Follow-ups

- FU-736-01 (low): the extension's own page shows no standby line.

## Releasing later (each step on the founder's word)

1. Release the AutoByteus app that reads contract version 2.
2. Tag `private-network-own-vpn-v1.0.0` in the extensions repository.
3. Add its catalog entry (the `extension.json` fields plus `packageUrl` and `sha256`) and release the catalog.
