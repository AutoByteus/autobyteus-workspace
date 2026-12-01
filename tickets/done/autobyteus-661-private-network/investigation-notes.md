# Investigation Notes — autobyteus-661, Stage 2: Private Network

## Investigation Meta

- Package: `autobyteus-661-private-network`; Task autobyteus-661 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager` for the founder ("Plan and delegate the next task", 2026-11-26).
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network`, branch `codex/autobyteus-661-private-network`, base `origin/personal` @ 41f6894d9d (fetched 2026-11-26); finalization target `origin/personal`.
- Authorities read (requirements gate, 2026-11-26): `references/requirements-engineering.md`, `finding-the-cause.md` and `ticket-scope.md` (read in this conversation for autobyteus-516); the archived autobyteus-516 ticket (`tickets/done/autobyteus-516-extensions/`): staged-plan.md Stage 2, pairing-contract.md, private-network-types.md, the probes.
- Status: started; the founder's first batch of decisions is open.

## Source Log

| Date | Source | Finding |
| --- | --- | --- |
| 2026-11-26 | Task autobyteus-661 | Scope: requirements, Product design, architecture design and the 2a proof-of-concept plan, each with the founder's approval; then the build Tasks with sizes. Open questions for the founder: which network first, devices, domain/TLS (self-hosted only), pairing-model unification, the `ENABLE_REMOTE_COLLABORATION` transition, any security-model change. |
| 2026-11-26 | `staged-plan.md` Stage 2 | AutoByteus Network program (Go, tsnet first, userspace: no administrator password, no system VPN, no clash with an existing Tailscale); one extension with a choice of network; bring your own VPN; `provides: "private-network"`. Sizes: 2a S–M, program M (new repository), extension + core changes M–L. Core changes: network admission, outbound peer requests through the local relay, the node access model's new identity source, Docker launcher publishing. |
| 2026-11-26 | `pairing-contract.md` (current 2026-11-25/26) | Records: node key, peer record `{nodeId,name,publicKey,machine,account,role}`, Visible, grant, pending, outstanding. Messages: `/autobyteus/info`, `/pair`, `/pair-accepted`, `/pair-rejected`, `/unpaired`, signed requests. Access code `abps_`, invite code `abhi_`. Gaps (§9): G1 desktop relay (HTTP CONNECT needed; not proved in Electron); unproved Tailscale sign-in, real keys, device approval, expiry, sharing, real networks; today's peers vs node-key peers (one model to decide); the transition of `ENABLE_REMOTE_COLLABORATION`. |
| 2026-11-26 | `tailscale status` (read-only, this Mac) | The founder's tailnet (account `ryan.zheng.work@`) already has: this MacBook Pro (`normys-macbook-pro`, Tailscale 1.98.2); `ryan-ai-linux` (Linux, active); the Android phones `xiaomi-civi-5-pro` (active) and `2109119dg` (offline); `normymac` (macOS, offline). Another account's `normymac.tail8d40f7.ts.net` (`normywq@`) is shared in. |

## Today's pairing and the collaboration switch (code, 2026-11-26)

- Peers: `<data>/remote-collaboration/peers.json` `{ peers: [{ nodeId, name, baseUrl, addedAt, peerSecret? }] }`, mode 0600, owner `PeerDirectory` (`autobyteus-server-ts/src/remote-collaboration/settings/peer-store.ts:11-58`, `domain/peer-node.ts`). Pairing by an invite text `abpi_{nodeId, addressCandidates, inviteCode}` (10 min) pasted on the other node, then an exchange that gives both nodes one shared secret (`settings/peer-pairing-service.ts:8-60`). Every peer request is signed with HMAC-SHA256 of that shared secret, with a 300 s window and nonces (`channel/peer-request-signature.ts:17-40`).
- Switch: `ENABLE_REMOTE_COLLABORATION` in `<data>/.env`; absent or not `true` = off (`settings/remote-collaboration-capability.ts:3-31`). It gates the address resolver (`peer-address-resolver.ts:49`), the directory (`peer-directory.ts:175`), pairing (`peer-pairing-service.ts:126,148`), discovery (`discovery/peer-node-discovery.ts:30`) and the gateway (`channel/peer-gateway.ts:326`). Web: `stores/remoteCollaborationCapabilityStore.ts:7`.
- The private-network contract instead uses one Ed25519 key per node and a peer record holding the other node's public key and machine (pairing-contract.md §1, §5). The two models cannot both be authoritative.
- The founder's data (read-only, counts only, no secret read out): 3 peers, all paired: `docker-8001`, `docker-8003` (local Docker nodes) and `ryan-ai-linux` (over Tailscale). `ENABLE_REMOTE_COLLABORATION=true`.

## Unknowns

| ID | Unknown | Resolution |
| --- | --- | --- |
| U-1 | Which network first | Founder (batch 1) |
| U-2 | PoC devices and timing; whether `ryan-ai-linux` runs his live node (no change to running nodes) | Founder (batch 1) |
| U-3 | Pairing-model unification; `ENABLE_REMOTE_COLLABORATION` transition | Requirements (batch 2) |

## Decisions

| ID | Decision | Owner | Reference |
| --- | --- | --- | --- |
| D-1 | **Tailscale first** (the founder's own account); Headscale later; NetBird only if a test shows a reason; an AutoByteus-hosted network is a separate business decision. The local network keeps working without the extension (add by address or access code, pair); no local-network discovery by broadcast. | Founder | 2026-11-26: "Okay thank tailscale then" |
| D-2 | **One pairing model: node keys** for every pairing (private network and plain address); today's shared-secret pairing and the invite text `abpi_` are removed | Founder | 2026-11-26: "Yeah I trust your reasonable recommendations" |
| D-3 | **Existing pairings: pair again after the update.** Each old peer keeps its node-list entry and shows "Pair again", which is one click for nodes this app controls. No automatic conversion (it would need a handshake kept only for this one-time switch). The founder has 3: docker-8001, docker-8003 and ryan-ai-linux. | Founder | same |
| D-4 | **`ENABLE_REMOTE_COLLABORATION` is deleted** with the update; a node collaborates exactly with its paired nodes | Founder | same |
| D-5 | **Pairing with someone else's node without the private network:** type its address → Pair → its owner Accepts. The pending request shows the caller's address, not a network account. Replaces the invite text. Own nodes pair in one click over any connection. | Founder | same |

## Validation still owed before the design (rule 13)

- Pair and Accept by plain address: there is no caller identity, so the peer record has no machine binding, and signed requests rest on the node key alone. This is a contract addition, to be proven by extending the pairing probe.
- The transition from old peers to "Pair again", and the deletion of the switch: walked against the founder's data shape on synthesized data.
- Real Tailscale: sign-in, key expiry, relays, the phone. Proof of concept 2a on his devices.

| D-6 | **Discovery on the local network added to Stage 2** (revises D-1's "no local discovery"): "Visible on my local network", off by default; DNS-SD/mDNS; same pairing by address | Founder | 2026-11-27: office use without Tailscale ("for a startup company, working in the office … obviously they don't use tail scale"), then "since you have validated yourself … if it works, then it's one approved" |
- 2026-11-27 `dns-sd -R/-B/-L` on this Mac: `_autobyteus._tcp` instance announced on loopback and Wi-Fi (if 14), found, resolved to `host:39999` with TXT `id=srv_probe661`, gone after withdrawal.
- 2026-11-27 Product Design Completed (private-network-661): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/private-network-661/ui-ux-spec.md`, 52 references, merged at 69f0ad18, worktree removed. No delegated Task to close: the delegation was part of autobyteus-661.

