# Product Design Request — autobyteus-661, Stage 2: Private Network (Tailscale first)

Purpose: `New Request` (follows the approved Stage-1 design extensions-ui-516).

## The founder's requested outcome (his words and decisions)

- The Task: "Plan and delegate the next task". Stage 2 of the Extensions roadmap is the Private Network extension. Its design goes through the Product Team ("the Product design with the Product Team").
- 2026-11-26 decisions:
  - **D-1:** Tailscale first ("Okay thank tailscale then"). Headscale, hosting, NetBird and an AutoByteus-hosted network are later. The local network works as today, with no discovery by broadcast.
  - **D-2…D-5** ("I trust your reasonable recommendations"):
    - one pairing model (node keys) on every connection;
    - existing pairings are paired again after the update;
    - the "remote collaboration" switch is deleted;
    - pairing with someone else's node without the private network: type its address → Pair → its owner Accepts. This replaces today's invite text.
- The requirements are approved (requirements-doc.md, UC-001…UC-011, REQ-001…REQ-017).

## Already designed and approved (extensions-ui-516, keep)

`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/extensions-ui-516/ui-ux-spec.md`, VIS-T*:
- the Private Network card;
- Manage Nodes sections (This node · Asking to pair · Controlled nodes · Paired nodes · Found on your private network);
- Pair one click for controlled nodes, and Pair / Accept / Reject / Cancel for others;
- "Visible on my private network";
- Create access code, and Controlled by … Revoke;
- Unpair, Remove;
- no collaboration switch, no trust switch.

## What this round must answer (only what changed)

1. **Tailscale only for now.** The approved card offers Tailscale, Headscale, Host and own VPN. Stage 2 builds only Tailscale. How does the card read now (sign-in, signed in, this machine, my machines), and are the other choices hidden or shown as later?
2. **Tailscale's own states (REQ-015).** Waiting for approval in the Tailscale admin; sign-in expired ("Sign in again"); signed out; network unreachable; tailnet access rules blocking (REQ-017).
3. **"Pair again" (REQ-012, UC-010).** After the update, every previously paired node is still listed and shows "Pair again". It is one click for a controlled node. It works once the other node also runs the new version; until then, a clear note.
4. **Pair by address with someone else's node (REQ-008, UC-006).** It replaces today's invite-text flow: where the owner types the address, the "<name> at <address> wants to pair" request with Accept / Reject on the other node, and Waiting / Cancel / declined on the asking node.
5. **Taking control over the private network needs this computer's node joined (REQ-010).** The message in Add a node when the code carries a private address and this computer's node is not on the private network.
6. **A teammate's node arriving by Tailscale sharing (REQ-016).** The Found row's "added by" when the network reports the sharer's account.

## Constraints and feasibility

- Proven by prototypes:
  - discovery, Pair / Accept / Reject / Cancel, signed requests, revocation;
  - pairing by address (APP 22/22);
  - the transition (synthesized data).
- **Not proven, for the proof on his devices; design them as provisional:**
  - real Tailscale sign-in;
  - the approval and key-expiry states;
  - shared machines' account;
  - the desktop relay in Electron (G1);
  - the phone over mobile data.
- Nothing exposes a node to the internet. No codes or keys in screenshots or logs (fixtures only).
- Non-goals: Headscale, hosting, NetBird, local discovery, a settings screen for your own VPN.

## Paths

- Requirements: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/requirements-doc.md`
- Investigation: `…/investigation-notes.md`
- Contract: `…/pairing-contract.md`
- Approved design: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/extensions-ui-516/`
- Reply to the Solution Designer of autobyteus-661 (this run).
