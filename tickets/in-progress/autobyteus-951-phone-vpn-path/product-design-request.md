# Product design request — autobyteus-951: connecting a phone over AutoByteus VPN

**The user's request** (2026-12-25, after his own trial): "finally it's connected. I'm pretty sure we have a user experience problem here ... It's so easy for the user to make. ... I'm the producer of this product. I made this mistake. ... We need to improve the user experience, the UI." His goal: "also configure for my phone. Just scan, that's it."

**What happened to him:** the page has a WireGuard code (blue button) and AutoByteus's own code (small link "The phone is on the VPN already"). With the phone on the VPN he asked "Where do I scan?", scanned the wrong code in AutoByteus, got "That isn’t an AutoByteus QR code", and the app then told him to open Tailscale. He had also added the phone while the router's port was not open, so his first code could never work. More: `requirements-doc.md`, `investigation-notes.md`.

**The user's own design decision** (2026-12-25, DEC-004), fixed: the WireGuard code belongs on the VPN extension's page, because it puts the phone on the VPN; Phone Setup shows only AutoByteus's code. His words: "it's a very small blue. And then I have to click that very small blue ... Why [the] wire guard QR code was displayed in that area in the phone setup area instead of under the extension ... naturally that code QR code should be displayed there".

**What the design must answer**
1. The whole path on the computer and the phone, from "Add a phone" to the open app: one step and at most one code at a time, and the app that scans it is unmistakable (REQ-001 to 003, 008).
2. How the extension's page goes on by itself when the phone is on the VPN, and leads to AutoByteus's code in Phone Setup, so that it feels like one path. What Phone Setup's VPN tab shows when no phone is on the VPN yet.
3. What AutoByteus on the phone says after a scan of the WireGuard code, on the VPN and not on it (REQ-004), and on "Can't reach" (REQ-005).
4. How the page says that the port was never reached from outside, without blocking (REQ-006).
5. Adding another phone; phones that can be told apart (REQ-003, 007).

**Fixed:** the WireGuard app stays; WireGuard inside our phone app is out (user's decision, DEC-001). No automatic router setup. The other tabs of Phone Setup do not change. Phone app 1.5.20 must also reach the end.

**Known facts the screens may rest on:** the page knows for each phone whether it is on the VPN and whether AutoByteus on it is connected, and asks every 2 seconds. The server knows whether anyone ever came in from outside; nobody can test the port on demand.

**Judge it as a stranger would.** My mistake last time was to check screens one by one. Please walk the whole path once with these real starting points: a phone with nothing; a phone with an old Tailscale entry and app 1.5.20; a phone already on the VPN with Phone Setup opened first; a port that is closed. At each step ask what the person would press or scan next. The user dislikes much text: one short sentence per step.

**Look first at** the screens of autobyteus-952, so that codes and buttons look and read alike: `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/node-connect-start-952/tickets/in-progress/node-connect-start-952/ui-ux-spec.md`. The screens to change: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md` (its name "AutoByteus WireGuard VPN" is now "AutoByteus VPN").

**Approval:** the user approves the screens and the wording. First show them to me; I walk the path, then we show him.
**Limits:** the repository is public: no real addresses, computer names or accounts. English and Simplified Chinese; phone apps as today; 1440 px and 390 px.
