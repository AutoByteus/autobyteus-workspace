# Investigation Notes — autobyteus-945: AutoByteus VPN

- Worktree `autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`, base origin/personal `3060fe3960`, finalization target `personal`.
- The user's domain, addresses and router details stay out of this file (public repository).

## 2026-12-24: the user's direction (his conversation with the Solution Designer)
- The VPN server is started from the extension itself: it downloads, starts, and that is it. "I want to make it as simple as possible." If a permission is needed, the extension handles it.
- On another computer he only configures it. Hosting starts on the current computer (a laptop); later the same server on a cloud computer.
- An existing VPN (WireGuard deployed elsewhere) stays usable. He leans to one extension: the server inside "Your VPN".
- People could buy it. What exactly is sold is not confirmed.
- Open: what is unstable with Tailscale (asked, not answered). So the result can't be judged against it.

## Facts
- November's plan was hosting with Headscale (`autobyteus-661-private-network/private-network-types.md` §3); December's was WireGuard (`autobyteus-736-own-vpn/investigation-notes.md`).
- Headscale needs a public HTTPS address and keeps the Tailscale apps. WireGuard needs one UDP port.
- The home router updates one dynamic-DNS name only; a second name needs its own updater.
- `tailscale netcheck` found no automatic port mapping on the router: the port is opened by hand.

## Probe `probes/hub-probe` (evidence/01-hub-probe.txt), Measured on macOS arm64, loopback only
- A WireGuard server inside an ordinary program, no administrator rights, no network interface: member to server, member to member, add and remove while running all pass; 440 to 461 Mbit/s member to member.
- Restart: in the first run (61 s limit) a quiet member had NOT come back; in the second it was back after 15 s, and after 13 s when the server started with saved member addresses. One run each: the benefit of saved addresses is not proven.
- Server address changed: a plain member stays cut off (26 s observed) until told the new address; then 4 to 5 s. Our own program can look the name up again. The phone app's behaviour is unknown.
- Not proven: a real phone, the official WireGuard apps, a path over the internet and router, Windows, Linux, macOS firewall prompts, sleep and wake.

## Limit to design for
- Without administrator rights only AutoByteus uses the VPN on a computer. To put the whole computer on it, use the WireGuard app with a file from the server, as on the phone.

## Current code (Read)
- `docs/modules/extensions.md`, `private-network-role.ts`: a provider with `provides: "private-network"` and no `networkKind` (the overlay kind, as Tailscale) runs its own program, which hands each connection to the node's caller socket and answers `status`, `machines`, `relay`. The new provider fits this role; which fields it cannot fill (`account`) is a design question.
- `network-interface-classifier.ts`: `vpnAddresses` come from the computer's interfaces, so Phone Setup would not see an address that exists only inside the program (REQ-010).

## Requirements decisions since then
In `requirements-doc.md` (DEC-001 to DEC-010) and `solution-revision-record.md`. The provider became an extension of its own. The user on testing and technical choices, 2026-12-24: "Your solution designer, you decide, okay?"

## Architecture investigation (2026-12-24)
Base: `personal` merged into the branch as `76b3e1dce8` (autobyteus-944 included).

Authorities read: `design-principles.md`, root `DESIGN.md`, `docs/design-cases.md` (index, first cases), `docs/modules/{extensions,private_network}.md`, `docs/design/node_access_model.md` (rules and scenarios). `TESTING.md`: headings and the emulator part only.

| Source | Observation |
| --- | --- |
| autobyteus-834 branch at `f4e92880db`, not merged | It takes contract version 5 and brings `messageTranslations`, `turnOffWarning`, `statusChanged`, `nodeName`. Ours is version 6 on top |
| `provider-switch.ts` | An overlay target must be `joined` within 60 s, or the old one comes back. A network that is not set up yet never passes |
| `stores/privateNetworkNodesStore.ts:59`, `ProviderSwitchDialog.vue:107,122`, relay `relay.go:44` | Three places take the private network's addresses to be Tailscale's |
| `remote-access-pairing-service.ts`, `NodeConnectionFlow` (Android, iPhone) | A pairing link is all a phone app needs; no new way to give a credential |
| `node-route-permissions.ts`, NA-6 | Routes without a credential are a short list; `remote/info` already shows the "ordinary not found" pattern |
| `node-visibility.ts` | Off unless switched on; one setting for every provider. Three readers |
| `extension-manager.ts` | `status()` is asked while an extension is off too |
| `extension-calls.ts` (834) | A failed action's text goes into the log: refusals must be data |
| `container-config.sh`, `commands.sh`, launcher entry | TCP only; `curl … \| bash -s -- <command>` works without an install; the hash trick keeps existing containers |
| iPhone `Info.plist`, `TransportSecurityPolicyTests.swift` | Plain http to `10.0.0.0/8` is allowed for the app's own requests and tested |
| Repository visibility (`gh repo view`) | `autobyteus-tailscale` and `autobyteus-extensions` are public |

Measured, loopback, one Mac:
- `evidence/03`: the contract, 18 of 18.
- `evidence/04`: 60 server crashes. Saved addresses with the check: slowest 0.2 s; the check alone: 7.4 s; saved addresses alone (as a phone): 0.0 s. This settles the open point of the first probe: saved addresses do help.
- `evidence/05`: the program can live in the Tailscale program's module.

The design in the Product Team's repository was reviewed from its specification and pictures; only Install and the settings opening by themselves were operated.

Not proven: a real phone and the official apps, a path over the internet and the router, Docker, Windows, Linux with our build, a domain update, firewall prompts, sleep and wake. The Mac's firewall was off during the probes.

## Supplements
| File | Status |
| --- | --- |
| `data-contract.md` | current, part of the design |
| Product Team's `ui-ux-spec.md` | approved, merged (`87ccf2c7`) |
| `product-design-request.md`, `product-design-review.md` | done; history |
| `probes/hub-probe`, `evidence/01` to `05` | evidence |
| `follow-ups.md` | FU-001, FU-002 |

## iPhone and the VPN's address (after IR-001, 2026-12-24)
- Apple, TN3179 "Understanding local network privacy" (developer.apple.com, read today): "A local network is an IP network associated with a broadcast-capable network interface. Such interfaces include Wi-Fi and Ethernet, but not cellular (WWAN) or VPN." So a request to `10.94.0.1` through the WireGuard app needs no Local Network permission by Apple's own definition.
- Apple's forum answers call `getifaddrs` the usual way to list interfaces and their addresses, and warn against judging by the interface's name (`utun`). D-11 compares the address only, not the name.
- Still not run on a real iPhone.

## Windows (API/E2E question, 2026-12-24)
Missed in the first investigation: the Windows app's node runs inside WSL, not on Windows itself.
- Microsoft, "Accessing network applications with WSL" (learn.microsoft.com/windows/wsl/networking, read today): WSL uses NAT by default; reaching it from the local network "isn't the default case in WSL 2". The way around it given there is `netsh interface portproxy … v4tov4`; `portproxy` forwards TCP only (general knowledge of the tool, not stated on that page). Mirrored mode (Windows 11 22H2 and later) lets the local network in, after a Hyper-V firewall rule set in PowerShell "with admin privileges".
- The app's own card (`WslNetworkSetupCard.vue`) leads to mirrored mode; its firewall command (`wslFirewallCommand.ts`) opens one TCP port.
- `docker/wsl/layer/autobyteus-wsl-start` sets `AUTOBYTEUS_WSL_NETWORKING`; the node reads it as `wslNetworking`.
- A node in Docker inside that same WSL can't see where it is. The owner's guide names it.
