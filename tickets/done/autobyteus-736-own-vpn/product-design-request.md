# Product Design Request — autobyteus-736: the WireGuard network provider ("Use my own VPN")

- **Purpose:** New Request. Requested by the founder (the user) on 2026-12-07, in the Solution Designer's conversation.
- **From:** the Solution Designer of the Software Engineering Team (`/solution_designer`), Project Task autobyteus-736.

## The founder's words (2026-12-07)

> "I guess you can send it to the product design team to work on the product so that I can see how it works, right? … how I imagine it will work is after I install this extension … if wire guard is already running … Sometimes wire guard give us some kind of configuration … how Alex uses his VPN server is that … he had some kind of client and he just … he needs to import some kind of configuration and then it's connected … now Alex installs this extension and then he also install both applications … I don't know what does Alex need to do in this case. So it's automatically connected or … how would this work."

**What he wants:** to see how it works for a real person, Alex, before anything is built.

## The case: Alex

- Alex's Mac mini (at the founder's home) runs a **WireGuard server**. Alex is abroad. His other computer has the **WireGuard app** with a configuration file imported from that server, so when the app is on, both computers are on one private network (addresses like `10.x.x.x`).
- He wants to use the AutoByteus on his Mac mini from his computer abroad: open its window, run agents there (control), or pair the two nodes so their agents work together.
- **Not "switch it on and everything works"** (the founder, explicitly). The goal is the fewest honest steps.

## What is decided (by the founder, with the Solution Designer)

1. **"Private network" is AutoByteus's own feature.** It is shown on the Nodes page: the "Private network" card in This node, "Found on your private network", Pair / Accept, and access codes.
2. **Each network provider is its own extension**, installed under Settings → Extensions in a **"Network providers"** group:
   - Tailscale (exists, free);
   - **WireGuard (this one, free)**;
   - an AutoByteus-hosted provider later (paid).
3. **Only one provider is on per node.** The Private network card lists only providers that are **installed** on that node. Installing happens only on the Extensions page.
4. **The WireGuard provider has two modes:**
   - **Mode 1, "Use my own VPN" (this request):** the user's WireGuard (or another VPN) is already running on the computer, through the WireGuard app. AutoByteus does not connect the VPN; it *uses* the network the VPN app made.
   - **Mode 2, "Host a network" (later, not in this request):** AutoByteus runs WireGuard itself and other machines join with an invite. It needs a technical proof first.
5. **Switching between two installed providers** (for example Tailscale → WireGuard) belongs to this Task. A node far away must not lose its own connection in the middle of a switch, so show what the user must know before switching.

## What the real test proved (2026-12-07, a real WireGuard network in throwaway machines, the current beta)

- **Today:** every connection over WireGuard is refused until someone types the VPN's address range into a hidden setting on each node and restarts it.
- **After that:** control (with an access code) and pairing work. But:
  - the app's own "Create access code" has no VPN address in it; a terminal command is needed today;
  - finding nodes on the VPN does not work at all.
- **Feasible:**
  - the node already knows its own VPN address;
  - asking every address of a typical VPN for "who are you?" took **1.6 seconds for 254 addresses** and found exactly the node that had chosen to be visible.
- **So mode 1 can offer, honestly:**
  - "Use this network" with no typing and no restart;
  - "Visible on my VPN";
  - "Found on your VPN" (name and VPN address of each visible node);
  - an access code that carries the VPN address;
  - Control with that code, or Pair → the other owner Accepts.
- **The access code remains the security step:** WireGuard does not tell AutoByteus *who* is calling, so a found node is never trusted by itself.
- **Not proven (do not show it as working):**
  - the phone app over WireGuard (no device was tested);
  - whether a client reaches *another client* through the server, which depends on the server forwarding traffic (it did in the test; Alex's Mac mini is unknown);
  - anything about mode 2;
  - AutoByteus importing a WireGuard configuration file itself.

## The journeys to show

1. **First setup on the Mac mini** (done once, by Alex through Screen Sharing over his VPN, or by someone at home):
   - install the WireGuard provider;
   - the Private network card shows it noticed the VPN ("Connected to a VPN: 10.x.x.1");
   - **Use this network**;
   - **Visible on my VPN** on.
2. **On Alex's computer abroad** (WireGuard app on): install the provider → **Use this network**.
3. **Nodes page there:** **Found on your VPN: "Alex's Mac mini" (10.x.x.1)**.
   - **Control** → paste the Mac mini's access code once (it carries the VPN address) → it is one of his controlled nodes.
   - Or **Pair** → the Mac mini's owner Accepts.
4. **Later days:** WireGuard app on → AutoByteus just works; nothing to do.
5. **States to show:**
   - the VPN app is off / not connected ("Turn on your VPN");
   - no VPN found on this computer;
   - the provider installed but off;
   - a found node that is someone else's (Pair, not Control);
   - nothing found (with a hint: the other node must turn on "Visible on my VPN");
   - **switching** from Tailscale to WireGuard with its warning.
6. **The Extensions page:** the "Network providers" group with Tailscale and WireGuard (free), each saying what it needs.

## Constraints and non-goals

- The founder's own words decide wording questions; write for a non-technical person.
- No public-internet exposure. AutoByteus never opens a port to the internet; nothing about router settings in mode 1.
- Do not design mode 2, the paid provider or phone-specific screens. You may show one placeholder line that mode 2 comes later, if it helps the picture.
- The existing product: the Nodes page (This node card with the Private network line; Found on your private network / local network; Controlled nodes; Paired nodes; Add a node with an access code), Settings → Extensions (cards with Install / On-Off / page). The app has English and Chinese.

## Open questions this design should help the founder decide

- Does "Use this network" need the user to confirm the address range it found (for example `10.x.x.0/24`), or is showing it enough?
- Where does "Visible on my VPN" live: on the Private network card, as "Visible on my private network" for Tailscale, or separately?
- How does switching providers explain what happens to nodes paired over the old provider?

## References (Software Engineering Team, read-only)

- Investigation notes (the decisions, the founder's words, the test results): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-own-vpn/tickets/in-progress/autobyteus-736-own-vpn/investigation-notes.md`
- What 737 built (the Private network card, Network providers, names): `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/tickets/done/autobyteus-737-extension-names/` (`design-spec.md`, `handoff-summary.md`)
- The earlier Product spec for the private network: `tickets/done/autobyteus-661-private-network/` and the Product Team's own `private-network-661` ticket.
