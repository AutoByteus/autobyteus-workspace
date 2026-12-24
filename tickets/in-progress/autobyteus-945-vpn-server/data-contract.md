# Data contract (DRAFT; C1 to C4 validated on one Mac, C5 and C6 not)

For autobyteus-945, requirements SR-003. Draft of 2026-12-24, made before the requirements approval, which waits only for the design merge. Not part of an approved design yet.
Sources read at base `3060fe3960`: `extensions.md` (parts 1 to 5), `private_network.md`, `private-network-role.ts`, `private-network-listener.ts`, `remote-access-pairing-service.ts`, `remote-access/domain/models.ts`; the Tailscale extension's `server/index.mjs`; the Tailscale program at `c0ab487`.

## What stays as it is
The provider is an **overlay** provider like Tailscale (no `networkKind`). Reused unchanged: the role actions `status`, `machines`, `relay`; the caller socket and its line; port 8000 on the private address. In the caller line `machine` is the device's id, `account` is null. So Found, Control and Pair need no new messages.

## C1. The server's saved state (`ctx.dir/state/network.json`, mode 0600)
Only the program reads and writes it.
| Field | Meaning | Read for |
| --- | --- | --- |
| `role` | `server` or `member` | what to run at start |
| `privateKey` | this computer's WireGuard key | the tunnel |
| `port` | UDP port, default 51820 | listening, codes |
| `address` | public address or domain name | codes, the page |
| `domainUpdate` | null, or `{provider, updateAddress, user, password}` | keeping the name current |
| `devices[]` | see below | who may connect |

Device: `id` (never changes), `kind` (`computer`, `phone`, `file`), `name`, `publicKey`, `ip`, `knows` (`address:port` it was last given; differs from the current one = "Old address"), `lastEndpoint` (saved when it changes, used to reach it after a restart), `lastSeenAt`.
A new code replaces `publicKey` and `knows` and keeps `id`, `name` and `ip`. A phone's or file's private key is never stored: it exists only in the code or file.

A member's file: `role`, `privateKey`, `ip`, `server {name, publicKey, address, port, localAddress}`.

The network is always `10.94.0.0/24` and the server `10.94.0.1`: the phone app can't read the WireGuard app, so it must know where to ask.

## C2. The join code (`abvpn_` + base32)
Server name, server public key, public address and port, local address, a **one-time private key and its own one-time ip**, expiry. About 160 characters. The joining program tries the public address, then the local one, sends its own new public key and name, and gets its id and ip.

The one-time ip comes from `10.94.0.224/27`, kept for codes only. The server lets that range reach the join port `8001` and nothing else: not the node, not other devices. The probe showed the ip is needed, because WireGuard gives one ip to one key only. The server keeps the one-time key until the expiry, only to answer "used". The same computer may ask again with the same key, in case its answer got lost.

## C3. Phone code and file
The standard WireGuard configuration text: private key, ip, server public key, `address:port`, allowed range `10.94.0.0/24` (nothing else goes through the VPN), keepalive 25 s.

## C4. Server and joined computers (inside the tunnel, `10.94.0.1:8001`)
One connection per joined computer, kept open, JSON lines:
- member → server: `join {publicKey, name}` (one-time key only); `hello`; `ping` every 3 s; `ack {port}` when it has taken a new address or port. Only an `ack` updates `knows`
- server → member: `joined {id, ip}` or `refused {code: used | expired}`; `network {address, port, machines[]}` at `hello` and at each change; `pong`

This one connection serves three needs: the machine list, learning a new address or port, and noticing quickly that the server restarted.

## C5. Additions to the extension contract (would be version 5)
| Addition | Read by |
| --- | --- |
| part 4 `status`: optional `needsSetup`, `removeWarning` | the card |
| part 5: `openPage {page: phoneSetup or manageNodes, device?}`, `saveFile {fileName, content}` | the desktop app |
| role action `addPhone {device?}` → `{device, qrText, expiresAt}` | Phone Setup |
| role action `phones` → `[{device, name, state: waiting, onNetwork}]` | Phone Setup |
| `ctx.privateNetwork.deviceRemoved(id)` | the node, to revoke that phone |

A new version is needed because "Add a phone" does nothing on an AutoByteus that doesn't know it. `turnOffWarning` comes from autobyteus-834; its state is not checked.

## C6. The phone app and the node (only over the private network)
- `GET /rest/remote-access/added-phone` → `{name}` for a phone just added; anyone else gets the ordinary "not found".
- `POST /rest/remote-access/added-phone {deviceName}` (after the tap) → the same answer as today's pairing exchange. Once, within 30 minutes of the code, and only with Phone Access on.

The node takes the phone's identity from the caller line, never from the request. The paired phone's record gets one optional field, `privateNetworkDevice`, so removing the device can revoke it. Existing records lack it and stay valid, so no migration is expected.

## Walked
C1 to C4 were run: `evidence/03-contract-probe.txt`, 18 of 18 pass. C5, C6 and the domain name are on paper only.

| Use case | Result |
| --- | --- |
| UC-001, 002 start | C1 |
| UC-003 domain name | C1 `domainUpdate` |
| UC-004 join, used, expired | C2, C4. Expired is read from the code itself |
| UC-005 phone, one scan | C3, C5, C6 |
| UC-006 file | C3 |
| UC-007 remove | C1, C5 `deviceRemoved` |
| UC-008 restart | `lastEndpoint`, C4. **Not measured** |
| UC-008, 011 new address or port | C4 for connected computers; `knows` finds the others |
| UC-009, 010 | No new data |

## Open
1. C5 and C6 need the real node and apps; they are checked when those parts are designed.
2. A Docker node learning its public address and publishing the port: not proven.
3. The cloud command: its form is not designed.
4. A node may see `10.94.0.0/24` on another network the phone is on. The one tap covers it (DEC-010).
5. New routes need rules and scenarios in the node access model.
6. Where the program lives (its own repository, or beside the Tailscale program, whose relay, hand-over and control packages it needs).
