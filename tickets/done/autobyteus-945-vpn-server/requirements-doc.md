# Requirements Document — autobyteus-945: AutoByteus VPN, our own VPN server as a network provider

## Document Status
- Status: `Approved`
- Current solution revision ID: SR-015 (design only; the requirements are SR-014: REQ-013 and REQ-015 made exact, AC-015 to AC-017; before it SR-012, Windows, REQ-017; SR-010, the shown name, and SR-007, the releases)
- Package identifier: `autobyteus-945-vpn-server`
- Request / ticket: Project Task autobyteus-945
- Requested by: `/project_task_manager`, from the user's request; direction refined by the user on 2026-12-24
- Requirements owner: Solution Designer. Date: 2026-12-24
- Direction approved by: User, 2026-12-24, "if public IP is directly okay, then that's fine from my side as well. Let's build it."

- Approved by: Solution Designer, 2026-12-24 (SR-004), within that direction and the user's words "Your solution designer, you decide, okay?". Baseline: this document and the Product Team's merged design (below). The user is informed in the conversation.
- Addition approved by: User, 2026-12-24, "this ticket includes the release of the extension … We should have release for both our core product and our extension" (REQ-016).
- Screens: `autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md` and its pictures, merged there as `87ccf2c7`.

## Problem And Desired Outcome
- Problem: the user finds Tailscale unstable. AutoByteus can use a VPN somebody already runs ("Your VPN"), but cannot run one.
- Desired outcome: install one extension, press Start, and this node runs a WireGuard VPN server. Other computers join with a code, a phone by scanning. No other server software, no administrator password.
- Success: his computers and phone reach his nodes at home and away with Tailscale off, and still do after a restart and a change of the public address.

## Use Cases
All are `New` (no current supported behavior) and `Supported Normal Scenario` unless noted. Basis: the user's direction of 2026-12-24.

| UC ID | Actor and trigger | Steps and outcome | Errors and refusals |
| --- | --- | --- | --- |
| UC-001 | Owner on a cloud server, which has no window: one command installs the extension, starts the VPN and prints a join code and an access code. With a window: Install, Start | The server runs. Its public address is filled in. The page or the command shows the port to allow in the provider's firewall. At home the owner joins with the first code and controls the server with the second | Port in use: retry or choose another port; download failed; no public address found: the owner enters it |
| UC-002 | Owner at home, on a Mac or a Linux computer: Install, Start | As UC-001, plus: which port to open on the router and for which computer; a domain name is optional | Not reachable from outside: said plainly, with what to check |
| UC-003 | Owner enters a domain name with its update password | The owner picks the provider and enters the user name and update password. The node keeps the name on the current public address | Provider refuses the password; provider unreachable |
| UC-004 | Owner makes a join code; another computer pastes it | That computer is on the VPN and sees the network's nodes; Control and Pair work as with other providers | Code used, expired or wrong; server unreachable |
| UC-005 | Owner adds a phone | **One scan.** The phone scans one QR code with the WireGuard app and switches the VPN on. When AutoByteus is then opened on the phone, it shows this node by name and connects with one tap, without a second code | Another VPN is active on the phone |
| UC-006 | Owner makes a WireGuard file for a computer | The whole computer is on the VPN through the WireGuard app | As UC-005 |
| UC-007 | Owner sees the devices and removes one | It is cut off at once. A phone is also revoked on this node | None |
| UC-008 | System: the server restarts, the computer wakes, or the public address behind a domain name changes | Joined computers come back by themselves | Server off: a joined computer says it gets no answer. Public address changed without a domain name: the server's page says so and each device gets a new code, keeping its name |
| UC-011 | Owner changes the address, domain name or port while devices exist | Connected computers learn it by themselves | Phones, WireGuard files and computers not connected at that moment are named and need a new code |
| UC-009 | Owner stops the server, switches provider, or removes the extension | The VPN ends for every device, after a warning naming that | None |
| UC-010 | User of "Your VPN" or Tailscale | `Passing through`: same as current | None |

## Scope Guardrail
- Out of scope: payment and licences; servers run by AutoByteus for customers; an AutoByteus phone app with WireGuard inside; sending internet traffic through the VPN; opening the router port automatically; autobyteus-944; any change to the VPN on the friend's computer.
- Non-goals: hiding WireGuard on networks that block it; working from behind an internet connection with no reachable public address.
- Preserved: UC-010; one network provider on per node; every request still needs a credential; AutoByteus itself is never opened to the internet.
- Prerequisites: autobyteus-834 (not merged). It brings the translated status line, the turn-off warning and the page messages this design builds on. The VPN program, the launcher and the phone apps do not need it.
- Review authority: as in the team's template.

## Requirements
| ID | Requirement | UC | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | A separate network provider extension. Installing it brings the server program; no other software | 001, 002, 004 | The provider role already hands a program's connections to the node (Tailscale extension) |
| REQ-002 | The server runs with no administrator password and no change to the computer's network settings | 001, 002 | Measured on macOS (hub-probe). Linux and Windows: the Tailscale program already runs a WireGuard network the same way there, in Docker too; our own build compiles for all five platforms and is not run yet |
| REQ-003 | A public IP address is enough. A domain name is optional and can be added or changed later | 001–003 | Known |
| REQ-004 | Joined devices reach the server's node and each other's nodes | 004, 005 | Measured on loopback |
| REQ-005 | A join code works once and for 30 minutes. It joins the network only: control still needs an access code. A phone's code is shown once. No code is logged | 004, 005 | Known |
| REQ-006 | Only added devices are answered. A removed device is cut off without a restart | 007 | Measured |
| REQ-007 | After a server restart, a joined computer is back within 30 s of the server running | 008 | Measured on loopback: 60 crashes, slowest 7.4 s (evidence/04). Plain WireGuard fails it: 132 s in 5 of 5 (evidence/02) |
| REQ-008 | With a domain name, a joined computer is back within 5 minutes of a public address change | 008 | Partly: 4 to 5 s once told; name update time not measured |
| REQ-009 | A phone recovers from the same events, or the page says what to do on it | 005, 008 | Partly: after a server crash a plain WireGuard device was back at once in 20 of 20 on loopback (evidence/04). A real phone: not tried |
| REQ-010 | Phone Setup and access codes offer the node's address on this VPN | 004, 005 | Read: today's VPN way lists interface addresses only |
| REQ-011 | The same server program runs on a cloud server, in Docker too, with its port published | 001 | As REQ-002. A UDP port published by Docker: not tried |
| REQ-013 | A phone needs one scan (UC-005). The node recognises a phone its owner has just added by that phone's own VPN key and gives it the usual phone credential, once and only within 30 minutes of making the code. The app shows the node's name, one the owner can recognise also for a server set up with the command, and connects after one tap: it can't check whose computer answers, because the scan went to the WireGuard app and other networks can use the same address. A phone with saved nodes offers the node in a row and never connects by itself. Any other phone pairs with a code as today. If the phone app cannot do this, Phone Setup's scan is the second step | 005 | Read: the node hands the app an ordinary pairing link, which both apps already open. Not run |
| REQ-014 | The UDP port can be changed (default 51820), because a router may already use it for another computer | 001, 002, 011 | Known |
| REQ-015 | Connected computers learn a new address, name or port by themselves; for the others a new code replaces the old one without removing the device. A joined computer keeps the address that worked until the new one has answered, so a wrong name does not cut it off | 008, 011 | Measured on loopback: back in 3.3 s; exactly the others named (evidence/03) |
| REQ-012 | How to add a device is written down for the owner | 004–006 | Known |
| REQ-018 | A Mac whose firewall is on may ask once whether the VPN program may accept connections. The owner is told before it happens | 002 | Measured (evidence/API-24): asked at the first join, no password; after Allow it works and is not asked again on reopening |
| REQ-017 | On Windows the AutoByteus app joins a VPN but does not offer to run one. The page says so and where to start it instead. A joined Windows computer is reached over the VPN like any other, by phones too | 002, 004, 005 | Read: the app's node runs in WSL, whose usual network lets no other computer in (Microsoft); joining only needs outgoing connections. Not run on Windows |
| REQ-016 | The ticket includes its releases: the extension (its VPN program, its package, its catalog entry) and AutoByteus itself with everything this ticket changes in it | all | Read: the three repositories' release guides; order in `design-spec.md`, Release order |

## Acceptance Criteria
| ID | REQ | Observable outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | 001, 002, 003 | Install and Start on a clean node: the server runs, no password asked, no interface added | Fresh node on macOS and Linux |
| AC-002 | 004, 005, 010 | A second computer joins by code and controls and pairs with a node | Two separate nodes |
| AC-003 | 005 | A used or expired code is refused, and no code or key is in any log | Automated |
| AC-004 | 006 | A removed device's next request fails; unknown packets get no reply | Automated |
| AC-005 | 007 | 20 restarts in a row, idle devices included: each back within 30 s | Automated |
| AC-006 | 008 | The name moves to a new address: joined computers are back within 5 minutes | Test name server |
| AC-007 | 009, 010 | A phone on mobile data opens a node with Tailscale off | The user's phone, with his yes |
| AC-010 | 013 | After one scan and switching the VPN on, opening AutoByteus offers the node and one tap connects; a phone not just added is refused | Phone emulator, then the user's phone |
| AC-008 | 011 | A Docker node on Linux hosts; an outside device joins | Throwaway container and server |
| AC-011 | 014, 015 | With one computer connected and one off, change the port: the first is back by itself, the second is named and back after a new code, still under its name | Automated |
| AC-012 | 001, 011 | On a server without a window, the command gives a join code and an access code that work from another computer | Throwaway server |
| AC-014 | 017 | On the Windows app's node: no Start, the sentence instead; a start asked for anyway is refused; Join works; Phone Setup offers the code for a phone that is on the VPN | A node told it runs in the Windows app, in both network modes; joining from behind a NAT. A real Windows PC when one is on |
| AC-015 | 018 | On a Mac's page the firewall sentence stands in the port note from Start until a device has connected | Page test; a Mac with its firewall on |
| AC-016 | 015 | The server is given a name that a connected computer can't resolve: it stays or comes back over the old address, also after a restart, and takes the corrected address by itself. The same when the port was changed in the same Save | Automated, with a network that drops packets from an address and port the computer has not sent to, as a home router does (on plain loopback the test proves nothing); and the case of API-32 |
| AC-017 | 013 | After the `vpn` command the server's name on members and phones is the server computer's name, not a container ID, also after the container was made anew | Throwaway server |
| AC-013 | 016 | On a computer with the released AutoByteus, the extension is offered under Extensions, installs and starts; on a clean server the printed command works as printed | The published releases, not local builds |
| AC-009 | all | "Your VPN" and Tailscale behave as before | Existing tests |

## Data Continuity
New data only: the server's key, its devices and its settings. Keys and the domain's update password are stored as secrets. Updates keep them; removing the extension deletes them.

## Decisions
| ID | Question | Decision and reason | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | WireGuard or Headscale | WireGuard: one UDP port, no certificate, no Tailscale app | User accepted | Decided |
| DEC-002 | Part of "Your VPN" or separate | Separate. The program structure differs, "Your VPN" stays free and unchanged, and it can be sold later | User left it open ("why not") | Decided |
| DEC-003 | Is a domain needed | No, optional | User | Decided |
| DEC-004 | Traffic | AutoByteus only on joined computers; the WireGuard file for a whole computer | Solution Designer, user informed | Decided |
| DEC-005 | Name | "AutoByteus VPN" (the user, 2026-12-24: "then change the name … use A"). It replaces "AutoByteus WireGuard VPN": the trademark policy (B.i.1) forbids the mark in a product name without permission, and he prefers another name to asking. "WireGuard" appears only to name the WireGuard app and its file, as in the approved screens, with the trademark line at the end of the page | User | Decided |
| DEC-008 | How many scans on the phone | One is the goal ("just scan, that's it … that would be the perfect way"). It changes today's rule that being on a VPN is never enough for a phone, only for a phone the owner has just added | User, 2026-12-24 | Decided |
| DEC-006 | Payment | Later, its own Task | Solution Designer, user informed | Decided |
| DEC-010 | Phone: by itself or one tap | One tap, still one scan. Reason in REQ-013 | Solution Designer, user to be informed | Decided |
| DEC-009 | Smaller choices from the design review | `product-design-review.md` | Solution Designer, user to be informed | Decided |
| DEC-007 | Who designs the screens | The Product Team (`product-design-request.md`) | User, 2026-12-24 ("Good points. Yeah.") | Decided |
| DEC-011 | What is released, and how | The extension and AutoByteus, both in this ticket (the user, words above). First AutoByteus as a beta together with the extension, so that he can try it on his own devices; then stable, which he decides after trying it. Reason: a real phone, his router and a cloud server can only be proven there; an AutoByteus older than this one shows "Needs a newer AutoByteus", so nobody else can install it by accident | Scope: user. Beta first: Solution Designer, user informed | Decided |
| DEC-012 | A Windows PC as the VPN's server | Not in this version. Reason: the app's node runs in WSL. In its usual network mode no other computer can reach it; Microsoft's way around that forwards TCP only, and this VPN needs UDP. In the other mode (mirrored) it needs a changed Windows setting, a restart of WSL and a firewall command as administrator, which is the opposite of "just start it", and nobody has tried it. Offering Start there would lead owners into a VPN no device can reach. The user's own plan is a Mac or Linux computer at home, or a cloud server. A node in Docker on a Windows computer can't tell where it runs and still offers Start; the owner's guide advises against it. A follow-up (FU-009) can add Windows | Solution Designer, user informed; he can reverse it | Decided |
| DEC-013 | macOS asks whether "autobyteus-vpn" may accept connections (firewall on) | Say it in the port note, where the owner still sits at that Mac, and say in the help where to allow it later. The released program is not signed in this version: macOS allows signed programs by default, so signing may remove the question, but it needs the Apple certificate in one more repository, which only the user can put there, and one click on Allow solves it. FU-014 | Solution Designer, user informed | Decided |
| DEC-014 | A server name that a joined computer can't resolve | The computer keeps the last address that answered, until the new one answers. Accepting it would mean a new code on every computer after one typing mistake | Solution Designer | Decided |
| DEC-015 | The server's name after the `vpn` command | The server computer's own name. A container ID can't be recognised, and recognising the name is the owner's only check before he connects a phone (DEC-010). It was FU-011; for the `vpn` command it belongs here | Solution Designer | Decided |

## Readiness
Approved. No decision waits for the user before implementation. Later steps that each need his yes:
- opening his router's port, his domain name, his phone, his computers;
- the stable release, after he has tried the beta.

The extension's release and the AutoByteus beta need no further yes: he asked for them in this ticket. They still wait for the checks to pass.

Proved only at validation, first on the list there: a real phone, a path over the internet, Docker, Windows, a domain update.
