# Data contract — AutoByteus WireGuard VPN (autobyteus-945, SR-004)

Part of the design (`design-spec.md`). C1 to C4 were run on one Mac: 18 of 18 checks pass (`evidence/03`, and with the shared module `evidence/05`). C5 to C7 were read against the code, not run. Checked against `personal` at merge `76b3e1dce8` and the autobyteus-834 branch at `f4e92880db`.

## What stays as it is
The provider is an **overlay** provider like Tailscale (no `networkKind`). Reused unchanged: the role actions `status`, `machines`, `relay`; the caller socket and its line; port 8000 on the private address. In the caller line `machine` is the device's id and `account` is null. Found, Control and Pair need no new messages.

## C1. The program's saved state (`ctx.dir/state/network.json`, mode 0600)
Only the program reads and writes it, in one atomic write (temporary file, then rename).

A server's file:

| Field | Meaning | Read for |
| --- | --- | --- |
| `role` | `server` | what to run at start |
| `id`, `name` | this computer as a machine of the network | `status`, `machines` |
| `privateKey` | this computer's WireGuard key | the tunnel |
| `port` | UDP port, default 51820 | listening, codes |
| `address` | public IP address or domain name; null = not found yet | codes, the page |
| `addressSource` | `found` (asked from an outside service) or `entered` | whether to keep checking it |
| `homeNetwork` | the local network's id when the address was set | "on another network" |
| `outsidePort` | the port a device from outside was last seen on; null = none yet | the port note |
| `domainUpdate` | null, or `{provider, updateAddress, user, password, lastSent, refused}` | keeping the name current |
| `devices[]` | below | who may connect |

Device: `id` (never changes), `kind` (`computer`, `phone`, `file`), `name`, `publicKey`, `ip`, `knows` (`address:port` it was last given; differs from the current one = "Old address"), `lastEndpoint` (saved when it changes; the server contacts it there after a restart), `lastSeenAt` (null = never connected).

- A new code replaces `publicKey` and `knows`; `id`, `name` and `ip` stay.
- A computer becomes a device when it joins, a phone or file when its code is made. A phone that never connected is replaced by the next phone code.
- A phone's or file's private key is never stored: it exists only in the code or file.
- Open join codes live in memory only; a restart of the program ends them.

A member's file: `role: "member"`, `id`, `name`, `privateKey`, `ip`, `server {name, publicKey, address, port, localAddress}`.

No file = not set up.

**What the server part keeps** (`ctx.dir/last-known.json`): `{role, serverName, devices: [names]}`, written when the program reports a change, removed when nothing is set up. The node asks an extension's `status()` while it is off too, when no program runs: `needsSetup` and `removeWarning` then come from here. It is a copy for texts only; the Tailscale extension keeps `last-machine.json` the same way.

The network is always `10.94.0.0/24` and the server `10.94.0.1`: the phone app can't read the WireGuard app, so it must know where to ask.

## C2. The join code (`abvpn_` + base32)
Server name, server public key, public address and port, local address, a **one-time private key and its own one-time ip**, expiry. About 160 characters. The joining program tries the public address, then the local one, sends its own new public key and name, and gets its id and ip.

The one-time ip comes from `10.94.0.224/27`, kept for codes only. The server lets that range reach the join port `8001` and nothing else: not the node, not other devices. The server keeps the one-time key until the expiry, only to answer "used". The same computer may ask again with the same key, in case its answer got lost.

## C3. Phone code and file
The standard WireGuard configuration text: private key, ip, server public key, `address:port`, allowed range `10.94.0.0/24` (nothing else goes through the VPN), keepalive 25 s.

## C4. Server and joined computers (inside the tunnel, `10.94.0.1:8001`)
One connection per joined computer, kept open, JSON lines:
- member → server: `join {publicKey, name}` (one-time key only); `hello`; `ping` every 3 s; `ack {port}` when it has taken a new address or port. Only an `ack` updates `knows`
- server → member: `joined {id, ip}` or `refused {code: used | expired}`; `network {address, port, machines[]}` at `hello` and at each change; `pong`

This one connection serves three needs: the machine list, learning a new address or port, and noticing quickly that the server does not answer.

## C5. Additions to the extension contract (version 6, on top of autobyteus-834's version 5)
All optional, so an older extension reads as before.

| Part | Addition | Written by | Read by |
| --- | --- | --- | --- |
| 1 description | `ownerRun: true`: the owner makes this network in the extension's settings | this package | the app (opens the settings when not set up, after Install and after a switch), the switch (does not wait for it to join), the visibility default (on) |
| 4 `status()` | `needsSetup: boolean` | all three network packages | the card's grey "Not set up"; the switch dialog |
| 4 `status()` | `removeWarning {text, translations}` (the shape of `turnOffWarning`) | this package | the Remove dialog |
| 4 role `status` | `range: "10.94.0.0/24"` | this package | which addresses lie on this network |
| 4 role `status` | `server {name, here, devices[]}`; `devices` are names, only when `here` | this package | Phone Setup, the switch dialog |
| 4 role action | `addPhone {device?}` → `{device, qrText}` or `{refused: "notServer" \| "noAddress"}` | this package | core, for Phone Setup |
| 4 role action | `phones` → `[{device, name, state: "waiting" \| "onNetwork"}]` | this package | core, for Phone Setup |
| 4 role action | `namePhone {device, name}` | core | this package: the phone's row |
| 4 `ctx.privateNetwork` | `host()` → `{name, runsInContainer, localNetwork: {id, address} \| null}` | core | this package: names, codes, notes |
| 4 `ctx.privateNetwork` | `deviceRemoved(id)` | this package | core, to revoke that phone |
| 5 bridge | `{openPage: "phoneSetup" \| "manageNodes", device?}` | the page | the app |
| 5 bridge | `{saveFile: {fileName, content}}`: a `.conf` name, at most 64 KB | the page | the app |

From autobyteus-834, used as they are: `messageTranslations`, `turnOffWarning`, `statusChanged`, `nodeName`.

## C6. The node's new routes
| Route | Who | Answer |
| --- | --- | --- |
| `POST /rest/private-network/phones {device?}` | owner | `{device, qrText, expiresAt}`, `no-store`; opens the 30 minutes for that phone; 409 when this node is not the server |
| `GET /rest/private-network/phones` | owner | `{server: {name, here} \| null, phones: [{device, name, state}]}`; `state` also `paired` |
| `GET /rest/remote-access/added-phone` | exempt, private network only | `{name}` (this node) for a phone just added; anyone else gets the server's ordinary "not found" |
| `POST /rest/remote-access/added-phone {deviceName}` | the same | `{mobileUrl}`: an **ordinary pairing link**, single use, 5 minutes; the phone app then does what it does after a scan today |

The node takes the phone's identity from the caller line, never from the request. The first successful pairing ends the 30 minutes. The window is kept in memory, like today's pairing codes.

The paired phone's record gets one optional field, `privateNetworkDevice {provider, device}`. Existing records lack it and stay valid: no migration.

## C7. The node's local control socket (for the cloud command)
`vpn-start <port>\n` → one JSON line, answered at once; the launcher repeats it every second:
- `{"state":"installing"}` or `{"state":"starting"}`
- `{"state":"running","joinCode":"abvpn_…","expiresAt":"…","port":51820,"address":"…"}`
- `{"error":"PROVIDER_ON" | "JOINED_ELSEWHERE" | "PORT_IN_USE" | "NO_ADDRESS" | "FAILED","message":"…"}`

## Examples
```json
{"role":"server","id":"dev_7c1e","name":"Home Mac","privateKey":"…","port":51820,"address":"203.0.113.7","addressSource":"found","homeNetwork":"gw_0f3a","outsidePort":null,"domainUpdate":null,
 "devices":[
  {"id":"dev_21aa","kind":"computer","name":"Laptop","publicKey":"…","ip":"10.94.0.2","knows":"203.0.113.7:51820","lastEndpoint":"198.51.100.4:61022","lastSeenAt":"2026-12-24T10:00:00Z"},
  {"id":"dev_90bc","kind":"phone","name":"Pixel 9","publicKey":"…","ip":"10.94.0.3","knows":"203.0.113.7:51000","lastEndpoint":null,"lastSeenAt":null}]}
```
The phone's `knows` differs from the current port, so its row says "Old address". Role `status` of a joined computer:
```json
{"state":"joined","message":"","machine":{"name":"Laptop","ip":"10.94.0.2","id":"dev_21aa","account":null},"range":"10.94.0.0/24","server":{"name":"Home Mac","here":false}}
```

## Walked against the use cases
| Use case | Reads and writes | Served? |
| --- | --- | --- |
| UC-001 cloud command | C7 writes C1, answers a C2 code; the access code is today's | Yes; Yes for a used port and another provider through `error` |
| UC-002 start at home | `host()` → C1; `outsidePort` drives the note | Yes |
| UC-003 domain name | `domainUpdate`; `refused` keeps a wrong password from being sent again and again | Yes: `lastSent` and `refused` added |
| UC-004 join, used, expired | C2, C4; expiry is read from the code itself | Yes (run) |
| UC-005 phone, one scan | `addPhone`, C6 | Yes: C6 answers an ordinary pairing link instead of a credential |
| UC-006 file | C3 | Yes |
| UC-007 remove | C1; `deviceRemoved` → `privateNetworkDevice` | Yes |
| UC-008 restart, new address | `lastEndpoint`; C4 `ping`; `homeNetwork` tells "moved" from "address changed" | Yes: `homeNetwork` added (restart run) |
| UC-009 stop, switch, remove | `turnOffWarning`, `removeWarning`, `server.devices`, `last-known.json` | Yes: `server.devices` added for the switch dialog, `last-known.json` for Remove and the switch while it is off |
| UC-010 other providers | No field they lack is required | Yes |
| UC-011 new address, name or port | C4 for connected computers; `knows` finds the others | Yes (run) |
