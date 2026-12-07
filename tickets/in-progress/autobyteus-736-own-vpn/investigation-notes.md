# Investigation Notes — autobyteus-736: plain WireGuard (own VPN)

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-own-vpn`, branch `codex/autobyteus-736-own-vpn`, base origin/personal `b441ecbb5c` (2026-12-05).
- Being written; probes in `probes/`, evidence in `evidence/`.

## 2026-12-05 — Founder direction: discovery over plain WireGuard

- Founder: "it would be really nice that when user use wireguard virtual network, we could also achieve auto discovery". His own setup: a WireGuard server on Alex's Mac mini; clients reach it at a subdomain of his (dynamic DNS); the home router forwards UDP 51820 to Alexs-Mac-Mini 192.168.2.32 (rule "WireGuard-Alex-Mac", recorded by the Computer Use Operator 2026-12-04). Nothing of it was touched.
- Earlier design (661 private-network-types.md §4c) said type 4 has no discovery because WireGuard keeps no machine list. That was true for discovery *from the network*; it does not rule out discovery *by asking*.
- Today's local discovery is mDNS (`private-network/local-network-mdns.ts`, `_autobyteus._tcp`, bonjour-service). Multicast does not cross a WireGuard tunnel (layer 3, no multicast), so it cannot be reused as is.
- Candidate: "Found on your VPN" by asking every address of the node's own VPN subnet (known from its interface: private address without MAC) on the AutoByteus port(s); only nodes switched to "Visible on my VPN" answer, only to callers inside the accepted range, with node ID + name (what mDNS TXT gives today). Pairing reuses the local-network Pair → Accept, since WireGuard tells nothing about who is calling. Limits: small subnets only (/24, perhaps up to /22); hub-and-spoke VPNs show only what the hub forwards.
- To prove on the throwaway network: a hub-and-spoke topology like his (hub = wg736-a, clients route through it).
- Extension or core (Task B question; founder asked 2026-12-05 "the network extension is what each node can install, right?"): yes, the extension is installed per node (`src/extensions/…`: catalog, package installer, role `private-network`); its server part runs the network program (Tailscale/Headscale). Discovery itself is already core: `POST /rest/remote/info` + `NodeInfoResponder` (asks every machine of the private network "who are you"; answers only while visible), `NodeVisibility` switches in `<data>/.env`, `found-nodes.ts`, local-network mDNS, Pair → Accept. For WireGuard the only new piece is the list of addresses to ask (every address of the VPN subnet instead of Tailscale's machine list) plus a "Visible on my VPN" switch (today the responder treats a non-private-network caller as local network). Recommendation: core, no extension (no program to run; an extension would make both nodes install something that only adds a range scan).
- Founder correction (2026-12-05): "not the tailscale extension, because we could build more and more extensions" — a WireGuard extension of its own, one extension per network type. Fits the 661 rule ("the core app doesn't depend on Tailscale; it asks for a private-network provider, and any extension can be that provider"). Facts: role `private-network` (`extension-description.ts`), at most one extension that is on per role per node (`extension-manager.ts:148` EXTENSION_ROLE_TAKEN). Consequence: as a provider, WireGuard and Tailscale are exclusive on one node (661 §4g said "own VPN" could be used together with types 1–3). Two levels: (1) extension uses the WireGuard the user runs (card, range, scan discovery); (2) extension runs WireGuard itself (userspace, like tsnet) and joins a WireGuard server with an invite — needs the hub to add the peer's key, i.e. close to type 3 "Host" on plain WireGuard; its own proof. Which role actions a WireGuard provider can fill (status, machines, caller, relay, listener handover) to be checked in the design.
- Founder (2026-12-05): "the extension module currently is very confusing. its actually for tailscale right?" Facts: the published catalog (AutoByteus/autobyteus-extensions, tag `catalog`) has two extensions: `voice-input` "Voice Input" and `private-network` "Private Network" ("Connect your AutoByteus nodes through your Tailscale account…", provides role `private-network`). The UI names the Nodes card "Private network" and never mentions Headscale. So one word, "private network", names three things: the generic slot (role), the Tailscale extension (id + name) and the Nodes card. A second network extension cannot be told apart. Candidate: name the extension by its network ("Tailscale"), keep "private network" only for the slot/card; changing the display name is cheap; changing the id `private-network` touches installed nodes' state (needs a sealed migration and the founder's approval).

## 2026-12-05 — Founder direction (verbatim) and resulting plan

> "first we should refactor obviously, its so confusing currently. second we could build additioanl extension which enables in general this more usable private virtual network supported by other vpn user setup themselves or this private network we could even build into the extension program itself, when user enable it, it becomes vpn server for this extension itself, the node is already inside this private network, on another machine i guess there is somekinda import process in order to join the network i am not expert you know the best"

1. **Refactor first** (own Task, prerequisite): the "Private Network" extension is the Tailscale extension; name extensions by their network, keep "private network" for the slot and the Nodes card. Scope to be investigated (catalog entry lives in AutoByteus/autobyteus-extensions; a catalog change is a signed extension release, so it needs the founder's word; the id change is avoided unless he wants it).
2. **New extension** (this Task, after 1), two modes:
   - **Use a VPN you set up yourself** (WireGuard, company VPN, any VPN): accepts its range, finds visible nodes by asking each address of the range, Pair → Accept (no caller identity).
   - **Host a network**: the extension program runs WireGuard itself in user space (no administrator password, no system VPN; like the Tailscale extension's tsnet), this node becomes the network's server and is inside it; another machine joins by importing an invite made on the host (one-time, expiring; carries the host's public address:port, the host's key and the new machine's address and first key; the joiner replaces that key over the tunnel at first contact). Because the host knows every machine, it can give the machine list and caller identity: one-click Pair, Connect/Allow as on Tailscale. A phone joins with the official WireGuard app from a QR the host shows. Needs: one UDP port reachable from the internet on the host (router forward + address, e.g. his dynamic-DNS subdomain) when machines are outside the home; WireGuard answers nothing without a valid key; AutoByteus itself stays unexposed. That port forward needs the founder's explicit yes. Traffic goes through the host (hub), so the host's upload bandwidth limits it. Needs its own proof of concept (user-space WireGuard + routing between members) before design approval.

- 2026-12-05: the throwaway network was taken down while 736 waits for autobyteus-737 (evidence/docker-after.txt); `probes/wg736-probe.sh up` rebuilds it. Input from 737 (DEC-737-05): the Tailscale-specific advice texts in core (`nodes.privateNetwork.possiblyBlocked`, `blockedAdvice`) need a provider-neutral home once a second network extension exists.

## 2026-12-05 — Founder: "how can we make alex life really easy? what is your plan here"

Plan given to the founder:
1. **autobyteus-737 first** (in implementation).
2. **736 stage 1, "Use my own VPN"** (Alex keeps his WireGuard on the Mac mini):
   - one click accepts the VPN range (no typing, no restart);
   - the access code carries the VPN address;
   - "Found on your VPN" lists the nodes, with Control / Pair;
   - Phone Setup's VPN way gives the phone its QR.
   - Proved on the throwaway network first.
3. **736 stage 2, "Host a network":** proof of concept, then design. Here AutoByteus replaces the manual WireGuard setup: invite codes for computers, a WireGuard QR for phones.
4. **A real check on Alex's Mac mini, only with the founder's (and Alex's) yes.**

Open question asked: what Alex wants to do. The assumption is that he uses the Mac mini's AutoByteus from his laptop and phone away from home, so stage 1 serves him first.

## 2026-12-06 — Founder: the goal for Alex (his words, in order; CORRECTED 2026-12-07)

> **Correction, 2026-12-07.** An earlier condensed version of this section ("he just enables it and then everything set up"; "enable and everything works matters more") misrepresented him. It quoted his first message without his correction in the next two. The founder, via the PM on 2026-12-07: "i never say something like just turn it on, it works by default this kinda thing … this is not like turn it on, it already works." What he decided is below, in his own words and in order.

1. First message: "on his own Mac mini he will install the software and also the network extension … and he will install our software on his another computer because he's not in … and then he just enable it … I don't know, and at least it will very easily help him … set it up from the software itself. He doesn't have to set up those VPN by himself, but of course, if he already has existing VPN, that's why I'm discussing with you … Currently we have the tail scale support provider, we need to support more."
2. Correcting himself: "No, it's not like it switches and everything works. It's not like that. Maybe he still needs to do something … I don't know what is the limitation here. The tail scale, I like how the tail scale works. It's already making things a lot easier."
3. Then, explicitly: "I'm not saying that … end to end, just turn it on into a work. Maybe it's not gonna be as simple as that, right? … at least for now, Alex already use the WireGuard VPN … Alex Mac mini and his computer already inside a certain network, right? … if they install both our software and … some kind of extension, he put it on, and then they are able to find each other, right? Then Alex is able to use … from where he is … to pair with the one from his Mac mini … or just to have access to create access code etc."

My answer, which he accepted (2026-12-06):
- The "Use my own VPN" mode first, for Alex's existing WireGuard: install AutoByteus and the extension on both machines; on each, one click "Use this network" (and "Visible on my VPN" on the Mac mini); "Found on your VPN: Alex's Mac mini" → Control with the Mac mini's access code, which carries its VPN address.
- The Mac mini's first setup is done once, through his WireGuard with Screen Sharing, or by someone at home.
- **Not zero steps:** install, one click on each machine, one code once. The access code is the security step, because WireGuard does not say who is calling.
- "Host a network" later, as the same extension's second mode, with a proof of concept first.

**Decided direction (authoritative for this Task):**
1. A provider extension `private-network-wireguard` ("WireGuard", free), one of several providers (Tailscale exists; a paid AutoByteus provider later) — 737 built the structure.
2. **Mode 1 first, "Use my own VPN"** (Alex's case): the user's own WireGuard, or any VPN. The extension accepts the VPN's range, nodes find each other by asking the range's addresses (only nodes switched to visible answer), then Control with an access code, or Pair → Accept.
3. **Mode 2 later, "Host a network":** the extension runs WireGuard itself, and other machines join by an invite. It needs a PoC, and a router port forward only with the founder's yes at that moment.
4. **Switching between installed providers** belongs here (DEC-737-11). A remote node must not lose its own connection mid-switch.
5. The Private network card lists only installed providers; installing happens under Settings → Extensions → Network providers (737).
6. The founder approves the design before anything is built. Nothing of his (Alex's Mac mini, its WireGuard, the router, his nodes) is touched without his yes at that moment.

**Context kept** (my analysis, not his decision): an AutoByteus-hosted network would remove the router step entirely, but it is a business decision (660). Tailscale remains the easiest option today.

## 2026-12-07 — Proof on a real WireGuard network (throwaway; Task part C)

**Setup:**
- Probe: `probes/wg736-probe.sh`. Three containers (`node:22-bookworm`, kernel WireGuard of Docker's Linux VM), hub and spoke like Alex's:
  - `wg736-a` is the WireGuard server, "the Mac mini", 10.77.0.1, with IP forwarding;
  - `wg736-b` is "Alex's computer abroad", 10.77.0.2, a node;
  - `wg736-c` is a device with no node, 10.77.0.3.
  - b and c each have only a as peer, `AllowedIPs 10.77.0.0/24`.
- a and b run the **released v1.5.15-beta.12** server package (arm64 asset; SHA-256 `8aebc156…7498`, equal to the release manifest) as a plain process (`node dist/app.js --host 0.0.0.0 --port 8000 --data-dir /data`; `/.dockerenv` removed, so the non-container admission path is used, as on a Mac). The `.env` is the minimal one the Docker starter's self-check writes.
- Nothing of the founder's was touched. Docker state before and after is identical (`evidence/docker-before-2.txt`, `docker-after-2.txt`). No key, access code or credential was printed: they moved container to container through pipes and files.

**Results:**

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| W0 | c → b through the hub | reached (the hub forwards between clients) | `01-up.txt` |
| T1/T3 | c → a and b → a over WireGuard, no setting | **refused**, `403 NODE_NETWORK_REFUSED` | `03-test-no-setting.txt` |
| T6a | access code without `--address` | **none**: "This node has no address another computer can reach. Pass --address" | same |
| T6b | access code with `--address 10.77.0.1:8000`; setup exchange from c | the code carries the address; the exchange is **refused** (403) without the setting | same |
| R | `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=10.77.0.0/24` typed in both nodes' `.env`, **then a restart** | c → a and b → a: **200**; the exchange from c over WireGuard: **201** (owner credential) | `04-test-with-range.txt` |
| F1 | a's "This node" access-code address (`/rest/node-access/access-codes/address`) | `{"address":null}`: the app's own access code never carries the VPN address | `05-facts-pair.txt` |
| F2 | a's network facts | `vpnAddresses: ["10.77.0.1"]`: the node *knows* its VPN address (Phone Setup's "Your VPN" way uses it); localNetwork 192.168.0.2, not allowed | same |
| F4 | turn on "Visible on my local network" on a | **refused** `LOCAL_NETWORK_NOT_ALLOWED`: the VPN is not the local network, so there is no way today to be found on a VPN | same |
| P1–P5 | b `pairWithNode(http://10.77.0.1:8000)` → a pending request → a accepts | **paired both ways**; b offered its own VPN address `http://10.77.0.2:8000` by itself; both list each other. It needs the range on BOTH nodes (the acceptance returns as a new connection) | same |
| D0/D1 | discovery by asking every address of 10.77.0.0/24 (`POST /rest/remote/info`, 1.5 s timeout, all at once) from b | **254 addresses in ~1.6 s**. Not visible: no answer (404, indistinguishable from "no AutoByteus"). With a's `LOCAL_NETWORK_VISIBLE=true` written directly into `.env` (the UI refuses it, F4): a answers `{nodeId, name}` | `06-discover.txt` |

**Answers to Task part A (plain WireGuard, today, beta.12):**
- **(a) A phone reaching a node:** possible only after typing the VPN range into a hidden server setting on the node and restarting it. Phone Setup knows the node's VPN address (F2). The phone app itself was not tested (no device); the setup exchange from c stands in for the network path.
- **(b) The desktop controlling a node on another computer:** works after the same typing and restart, but only with an access code made in a terminal with `--address` typed by hand. The app's own "Create access code" has no address to put in (F1, T6a).
- **(c) Two nodes paired:** works by typing the other node's VPN address under "Pair with someone else's node", with the range typed and restarted on **both** nodes.
- **Does not work:**
  - finding nodes on the VPN (F4; mDNS does not cross WireGuard);
  - the access code's address;
  - any screen for the range;
  - the change taking effect without a restart.
- **Typed by hand:** the range on every node (`AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`), the restart, the terminal command with `--address`, and the other node's VPN address.

**Design-relevant facts:**
- Discovery by asking the range is fast and cheap for a /24 (1.6 s), and it already exists as `POST /rest/remote/info` with the visibility rule.
- The hub forwards between clients in this Linux setup. A macOS WireGuard server may need forwarding enabled; Alex's setup is unknown, so it is not assumed.
- The admission setting is read once per process (`getNodeBrowserAccess`), hence the restart.

## 2026-12-07 — Product Design Requested (by the founder)

- The founder asked for the Product Team to show how it works. The brief is `product-design-request.md`. It was delegated to `/product_team`: team run `product_team_7de65ef86fcf47bf9db7e6a453fee560`, coordinator `product_ui_ux_designer_c28f9fb2411d4f3b86b186ec07e5c683`. Mode 1 only; the Product Team reports back to the Solution Designer.
- His mental model: the WireGuard app imports a configuration file and connects. Recorded as context. AutoByteus importing a configuration itself (the extension running WireGuard like the Tailscale extension runs tsnet, with a config made by his existing server) is **unproven** and is a candidate between mode 1 and mode 2, for the founder to decide later.

## 2026-12-07 — The same proof on OpenVPN (is mode 1 VPN-agnostic?)

The founder: "if they are for other VPNs not guaranteed then let's still call it wire guard … you understand whether this is a general VPN or not". Renaming later costs a migration on every node (as in 737), so I tested before naming.

- **Probe:** `probes/ovpn736-probe.sh`. OpenVPN 2.6 (Debian bookworm), `dev tun`, `topology subnet`, `client-to-client`, its own PKI made inside the server container, and the client `.ovpn` files piped to the clients. Same shape as the WireGuard test: a = server and node 10.88.0.1, b = client and node 10.88.0.2, c = client 10.88.0.3. beta.12.
- **Evidence:** `07-ovpn-up.txt`, `08-ovpn-test.txt`; Docker state before and after identical; no secret in the evidence.

| # | Check | Result |
| --- | --- | --- |
| O0 | the tun interface | `link/none` (no hardware address); c reaches b through the server |
| O1 | c → a with no setting | refused, `403 NODE_NETWORK_REFUSED` (same as WireGuard) |
| O2/O3 | the range `10.88.0.0/24` set, then a restart | c → a and b → a: 200 |
| O4 | a's network facts | `vpnAddresses: ["10.88.0.1"]`: detected as a VPN, exactly like WireGuard |
| O5 | a scan of 254 addresses from b | 1568 ms; finds exactly the visible node a |

**Conclusion:** mode 1 is VPN-agnostic for routed (layer-3, tun) VPNs. It was proven on WireGuard and OpenVPN; nothing in it is WireGuard-specific.

**Known limits, not tested, stated in the product:**
- layer-2 VPNs whose interface has a hardware address (OpenVPN `tap`, ZeroTier) are classified as a local network, not a VPN;
- company VPNs that block traffic between clients;
- ranges too large to ask (above /24, for example a company /16) → add by access code, no discovery.

**Naming decision (DEC-736-01, the Solution Designer; the founder: "you understand whether this is a general VPN or not"):**
- The mode-1 provider is **"Your VPN"**, id **`private-network-own-vpn`**. "Your VPN" is already the name of Phone Setup's way for the VPN this computer is on, the same concept, so one word keeps one meaning.
- **"WireGuard"** (`private-network-wireguard`) is reserved for the later provider in which AutoByteus runs WireGuard itself: hosting a network, or importing a WireGuard configuration. This Task is now the "Your VPN" provider.
- 2026-12-07: the founder confirmed the naming: "okayyy i agree with your naming" ("Your VPN", `private-network-own-vpn`; "WireGuard" reserved for later).
- 2026-12-07 ~09:35 UTC: the first Product Team run (product_team_7de65ef86fcf47bf9db7e6a453fee560) had stopped at about 06:35 UTC, partway through its baseline refresh, and its Task was closed (sending to it was refused: TASK_AGENT_RESOURCE_CLOSED). It was re-delegated to `/product_team` as team run `product_team_5e6f2c71c6ef47e89cd16a2fe501b825` (coordinator `product_ui_ux_designer_9b8d72a65d0a4107b321743475b5bd7d`), told to continue from the uncommitted baseline worktree `autobyteus-web-design-worktrees/extensions-nodes-baseline-refresh-736` and to use the name "Your VPN".

## 2026-12-07 — Consistency check of the Product Team's clickable design (at the founder's request)

- Design: `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/own-vpn-736` (branch `design/own-vpn-736`, commit `21413da6`), decisions D1–D7. Reviewed from the 23 captures, the copy and the simulated backend; the clickable app rendered empty in my browser tool.
- Consistent: the provider, D1–D7, the proven behaviours, and backend assumptions 2 and 4–8.
- Sent back as C1–C8:
  - C1: the range on macOS/Windows with /32 configs is unproven; it needs routes, and a "size unknown" state;
  - C2: discovery only on known ports 29695/8000;
  - C3: Docker nodes cannot see the computer's VPN;
  - C4: VPN pairs should record `provider: private-network-own-vpn` without a machine (a contract decision for the design);
  - C5: a green dot on an unavailable peer;
  - C6: a different VPN coming back should be offered again, not used silently;
  - C7: several VPNs at once;
  - C8: the `#network-providers` anchor (FU-737-03).
- Proof still needed before the backend promises it: the range detection on a real Mac (macOS `utun`).

- **2026-12-07, the founder on approval:** "Yeah you are validate okay after you're validate okay then you will implement". He delegates the design approval: once the Product Team's revision resolves C1–C7 and the Solution Designer validates it, the design counts as approved and implementation starts. Recorded as the approval basis for 736.

- 2026-12-07: the Product revision `17f925a0` (D8–D13) resolves C1–C7. Answers sent:
  - no_range admission: accept private source addresses whose route goes through the VPN interface (route-based), pending the macOS proof;
  - Your VPN → Tailscale: keep the remote-window warning;
  - new C9: with several VPNs, switching from Tailscale must pick one in the dialog, or a remote node is stranded (DEC-737-11).
- Validation: approved once C9 is fixed (the founder's delegation).

## 2026-12-07 — macOS proof (C1, REQ-001): how a Mac reports a WireGuard tunnel to Node

- **Where:** a GitHub-hosted `macos-15` runner, run `47911413890` (the `macos-14` leg was refused: "configuration not supported"). The throwaway branch `probe/736-macos-vpn` is deleted; the workflow is kept as `probes/probe-736-macos-vpn.yml`; the log is `evidence/09-macos-utun-probe.txt`.
- **Setup:** `wireguard-tools` + `wireguard-go` (Homebrew), `wg-quick up` with two client configs and no real peer (endpoint 127.0.0.1). Keys were generated on the runner and never printed.
  - `wgA`: `Address = 10.77.0.2/32`, `AllowedIPs = 10.77.0.0/24` (the common client style);
  - `wgB`: `Address = 10.78.0.2/24`.
- **Results:**
  - **Interfaces:** `utun4` and `utun5`. macOS's own `utun0`–`utun3` already exist, with IPv6 link-local only, so the numbering is not stable → store the chosen VPN **by its range**, not by its interface name (C6 confirmed).
  - **What Node sees** (`os.networkInterfaces()`):
    - `utun4` = `{"address":"10.77.0.2","netmask":"255.255.255.255","cidr":"10.77.0.2/32","mac":"00:00:00:00:00:00"}`;
    - `utun5` = `{"address":"10.78.0.2","netmask":"255.255.255.0","cidr":"10.78.0.2/24","mac":"00:00:00:00:00:00"}`.
    - Both have no hardware address, so today's classifier counts them as VPN addresses.
    - **With a /32 client config the prefix says nothing about the VPN**, as C1 suspected.
  - **Routes** (`netstat -rn -f inet`): `10.77/24 utun4 USc`, `10.78/24 utun5 USc` (+ the host routes); `route -n get 10.77.0.9` → interface `utun4`, mask `255.255.255.0`. So **the range comes from the routes through the interface**: wg-quick adds one route per AllowedIPs entry (`route -q -n add -inet 10.77.0.0/24 -interface utun4`).
- **Conclusion for the design (REQ-001, DEC-736-03):**
  - range = the interface prefix when it is wider than /32, else the private routes through the interface;
  - admission for an unknown or full-tunnel range = private source addresses whose route goes through that interface.
- **Limits:**
  - The official macOS WireGuard app (a Network Extension) was not tested; it also uses a `utun` plus routes, so it is expected but unproven.
  - Windows is unproven.
