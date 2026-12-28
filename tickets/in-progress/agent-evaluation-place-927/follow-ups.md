# Follow-ups — autobyteus-927

| ID | What | Why not here | Urgent | Sent |
| --- | --- | --- | --- | --- |
| FU-001 | An address on the owner's AutoByteus VPN for a page that runs on his computer, as Tailscale Serve gives one today. Details below | The VPN is another feature; found when the user wanted to see this ticket's design page | No | `/project_task_manager`, 2026-12-28, at the user's request |

## FU-001: a VPN address for a local page

**The user's words (2026-12-28):** "Is it possible to create one address using that VPN? … earlier we're able to use Tailscale and Tailscale is able to give us one Tailscale address. But how can we get one address ourselves for our own VPN? … if it's not supported, then I guess you have to send a message to the project task manager."

**Use case:** an agent starts a page on the user's Mac, for example a design at `http://127.0.0.1:3927/agent-builder`. The user opens it on his phone, which is on his AutoByteus VPN, without Tailscale.

**Today (read in code and documents, not tried on a phone):**
- The Mac is the VPN's server and has the address `10.94.0.1`. This address exists only inside the program `autobyteus-vpn`; it is not a network address of the Mac.
- The program answers there on two ports only: 8000 leads to the AutoByteus node, 8001 is for the VPN itself (`internal/vpn/network.go`, `internal/vpn/server/server.go`, `internal/vpn/member/member.go` in `autobyteus-tailscale`; `autobyteus-server-ts/docs/modules/private_network.md`, "What AutoByteus VPN's program opens"). So `http://10.94.0.1:3927` can't reach the page, whatever address the page's own server listens on.
- The skill `tailscale-serve-sharing` knows Tailscale only.

**Wanted:** something like Tailscale Serve: share one local port on the VPN address, see what is shared, stop sharing it; usable by agents, for example through a tool or skill.

**For whoever designs it:**
- A phone with the WireGuard app reaches `10.94.0.1` in its browser. Joined computers do not: there the VPN lives inside the program, and only the app reaches it, through the relay. The Mac itself can't open the address in a normal browser either.
- Only the chosen port, only for the devices on the VPN, nothing on the local network or the internet; off again when the work is done or the program restarts, or clearly listed.
- Pages are plain `http` there. Browsers then refuse microphone, camera and some other features; Tailscale Serve gives `https`.
- A page on another port of the node's address is another origin; check it against the node's origin rules.
- Dev servers may refuse an unknown host name or address (Vite's allowed hosts).
