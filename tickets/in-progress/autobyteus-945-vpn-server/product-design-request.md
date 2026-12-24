# Product Design Request — autobyteus-945: AutoByteus WireGuard VPN (a network provider that runs the VPN server)

- Purpose: New Request. The user (Ryan, the founder) agreed to the Product Team designing the screens on 2026-12-24, in the Solution Designer's conversation.
- From: the Solution Designer, Software Engineering Team. Project Task autobyteus-945.

## The user's words (2026-12-24, voice, condensed)
- "I want to make it as simple as possible … I just start it, then a VPN server is started from the extension itself."
- "They don't even need to run separately another software. They just download, because the extension just downloads, start the VPN server, and that's it. If it needs permission, then permission handle it."
- "On the other computer, I can just configure it."
- "If I deploy our product onto a server … it always has a public IP address … I just installed this extension, I started."
- "If public IP is directly okay, then that's fine from my side as well. Let's build it."
- On the phone: "I go to the phone setup, I scan, then I automatically connect? … I think WireGuard has one application on the phone … then I scan … how does this work?" He was unsure how the phone works, so that journey must explain itself.

## Requested outcome
Simple screens for a new network provider, next to Tailscale and "Your VPN", that starts a VPN on this computer or joins one, and adds computers and phones. The requirements are in `requirements-doc.md`: UC-001 to UC-010, REQ-001 to REQ-012.

## Decided
- A separate extension in "Network providers". One provider on per node. "Your VPN" and Tailscale stay as they are.
- Name: "AutoByteus WireGuard VPN" (the user's choice, 2026-12-24). Publishing it needs the trademark owner's permission; the fallback is "AutoByteus VPN", so keep the name easy to change. Do not use the WireGuard logo. Include "WireGuard is a registered trademark of Jason A. Donenfeld."
- A public IP address is enough; a domain name is optional.
- On joined computers only AutoByteus traffic uses the VPN. A WireGuard file puts a whole computer on it.
- Payment is not part of this. Show no price or buy step.

## The journeys
1. Cloud server: install, Start, allow one port in the provider's firewall.
2. At home: install, Start, open one port on the router for this computer (the app cannot do it). Optionally a domain name and its update password, because a home address changes.
3. Another computer: install, Join, paste a one-time code. Then the Nodes page as with other providers.
4. Phone: ONE scan (the user: "just scan, that's it"). WireGuard's own app scans the code (shown once) and the VPN is switched on; opening AutoByteus then connects without a second code (REQ-013). Unproven, so also design the fallback in which AutoByteus scans the Phone Setup code second. A phone normally runs one VPN at a time.
5. Devices: see them, remove one.
6. Problems: not reachable from outside; port in use; code expired or used; server off; address changed; stopping, switching or removing ends the VPN for every device; this computer sleeps or leaves home.

## Feasibility
- Measured (loopback, one Mac): the server without an administrator password; device to server and device to device; adding and removing while it runs.
- Unproven, do not design a promise on it: fast reconnecting after a restart (REQ-007), the phone recovering by itself (REQ-009), Docker and cloud servers (REQ-011), whether the app can test by itself that it is reachable from the internet.

## Constraints
- Written for a non-technical person. English and Chinese, desktop and phone width.
- The user wants very simple pages: few controls, one fact said once.
- Invented addresses and names only; none of the user's own domain names or addresses.

## Open for the design
- Where Start, Join and the device list live: the extension's page, the Private network card, or both.
- How the page says "scan, switch on, open AutoByteus" in the fewest words.

## Sources
- Current structure: `autobyteus-server-ts/docs/modules/extensions.md`; "Your VPN" records in `tickets/done/autobyteus-736-own-vpn/` and its spec in the design repository, `tickets/done/own-vpn-736/ui-ux-spec.md`.
- Return the result to the Solution Designer.
