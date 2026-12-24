# Data contract — AutoByteus VPN (autobyteus-945, SR-015)

Part of the design (`design-spec.md`). C1 to C4 were run on one Mac: 18 of 18 checks pass (`evidence/03`, and with the shared module `evidence/05`). C5 to C8 were read against the code and the approved screens, not run. Checked against `personal` at merge `76b3e1dce8` and the autobyteus-834 branch at `f4e92880db`.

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
| `addressSource` | `found` (asked from an outside service) or `entered`; an entered address equal to the found one is `found` | whether to keep checking it |
| `changedFrom` | the public address before it changed by itself; null when the owner saves an address or no device has an old one | the problem `addressChanged` |
| `home` | null, or `{networkId, publicAddress}`: the network the port was opened on and its public address (null = not known), set at Start and at each saved address; the public address is renewed by each lookup made on that network | the problem `anotherNetwork` |
| `outsidePort` | the port a device from outside was last seen on; null = none yet | the port note |
| `domainUpdate` | null, or `{provider, updateAddress, user, password, lastSent, refused}` | keeping the name current |
| `devices[]` | below | who may connect |

Device: `id` (never changes), `kind` (`computer`, `phone`, `file`), `name`, `publicKey`, `ip`, `knows` (`address:port` it was last given; differs from the current one = "Old address"), `lastEndpoint` (saved when it changes; the server contacts it there after a restart), `lastSeenAt` (null = never connected).

- A new code replaces `publicKey` and `knows`; `id`, `name` and `ip` stay.
- A computer becomes a device when it joins, a phone or file when its code is made. A phone that never connected is replaced by the next phone code.
- A phone's or file's private key is never stored: it exists only in the code or file.
- Open join codes live in memory only; a restart of the program ends them.

A member's file: `role: "member"`, `id`, `name`, `privateKey`, `ip`, `server {name, publicKey, address, port, localAddress, lastAnswered}`. `lastAnswered`: null, or `{address, port}`, the public address and port at which the server answered last.
- **Written** at every answer over a public address, before a new address in that answer is taken. An answer over the local address leaves it as it is. A new address told by the server replaces `address` and `port` only.
- **Order to try**, each entry once: (1) `address`, (2) `localAddress`, (3) the address of `lastAnswered`, these three at the present `port`; (4) `lastAnswered` with its own port, when that differs.
- So a name the computer can't resolve, or a record that is not there yet, does not cut it off, also when the port changed in the same Save. It hears the correction over the old address.

No file = not set up.

**What the server part keeps** (`ctx.dir/last-known.json`): `{role, serverName, devices: [names of devices that have connected before]}`, written when the program reports a change, removed when nothing is set up. The node asks an extension's `status()` while it is off too, when no program runs: `needsSetup` and `removeWarning` then come from here. It is a copy for texts only; the Tailscale extension keeps `last-machine.json` the same way.

The network is always `10.94.0.0/24` and the server `10.94.0.1`: the phone app can't read the WireGuard app, so it must know where to ask.

## C2. The join code (`abvpn_` + base32)
Server name, server public key, public address and port, local address, a **one-time private key and its own one-time ip**, expiry. About 160 characters. The joining program tries the public address, then the local one, sends its public key and name, and gets its id and ip. The key is a new one, except when this computer already belongs to that server: then it uses the key it has, so it keeps its row even with an ordinary new code.

The one-time ip comes from `10.94.0.224/27`, kept for codes only. The server lets that range reach the join port `8001` and nothing else: not the node, not other devices. The server keeps the one-time key until the expiry, only to answer "used". The same computer may ask again with the same key, in case its answer got lost.

## C3. Phone code and file
The standard WireGuard configuration text: private key, ip, server public key, `address:port`, allowed range `10.94.0.0/24` (nothing else goes through the VPN), keepalive 25 s.

## C4. Server and joined computers (inside the tunnel, `10.94.0.1:8001`)
One connection per joined computer, kept open, JSON lines:
- member → server: `join {publicKey, name}` (one-time key only); `hello`; `ping` every 3 s; `ack {port}` when it has taken a new address or port. Only an `ack` updates `knows`
- server → member: `joined {id, ip}` or `refused {code: used | expired | otherDevice, name?}`; `network {address, port, machines[]}` at `hello` and at each change; `pong`

A machine is `{id, name, ip, kind: "server" | "computer" | "phone" | "file", online}`. The list holds the server and every device, the receiver included. `online`: a computer while its connection is open, a phone or file while its last handshake is under 3 minutes old, the server always. A member names a caller from this list, so phones are in it; role `machines` gives the node the server and the computers only, without this one.

This one connection serves three needs: the machine list, learning a new address or port, and noticing quickly that the server does not answer.

## C5. Additions to the extension contract (version 6, on top of autobyteus-834's version 5)
The number is 7 if autobyteus-60 merges first (design-spec, Release order, step 3).
All optional, so an older extension reads as before.

| Part | Addition | Written by | Read by |
| --- | --- | --- | --- |
| 1 description | `ownerRun: true`: the owner makes this network in the extension's settings | this package | the app (opens the settings after Install and after a switch while it needs setup), the switch (is done at once while it needs setup; otherwise it waits as today), the visibility default (on) |
| 4 `status()` | `needsSetup: boolean` | all three network packages | the card's grey "Not set up"; the switch dialog |
| 4 `status()` | `removeWarning {text, translations}` (the shape of `turnOffWarning`) | this package | the Remove dialog |
| 4 role `status` | `range: "10.94.0.0/24"` | this package | which addresses lie on this network |
| 4 role `status` | `server {name, here, port, devices[]}`; `devices` are the names of devices that have connected before, only when `here` | this package | Phone Setup, the switch dialog |
| 4 role `status` | `problem: "portInUse" \| "noAnswer" \| null`: why the state is `unreachable` | this package | the switch, to say why it went back |
| 4 role action | `addPhone {device?}` → `{device, qrText}` or `{refused: "notServer" \| "noAddress"}` | this package | core, for Phone Setup |
| 4 role action | `phones` → `[{device, name, onNetwork}]`; true once the phone connected with its latest code | this package | core, for Phone Setup |
| 4 role action | `namePhone {device, name}` | core | this package: the phone's row |
| 4 `ctx.privateNetwork` | `host()` → `{name, runsInContainer, inWindowsApp, localNetwork: {id, address} \| null}`. `localNetwork` is null in a container or when there is none. `inWindowsApp` is true when the node runs in the Windows app's WSL, in either network mode (`wslNetworking` is not null) | core | this package: names, codes, notes |
| 4 `ctx.privateNetwork` | `deviceRemoved(id)`; the node adds which extension calls | this package | core, to revoke that phone |
| 5 bridge | `{openPage: "phoneSetup" \| "manageNodes", device?}` | the page | the app |
| 5 bridge | `{saveFile: {fileName, content}}`: a `.conf` name, at most 64 KB | the page | the app |

From autobyteus-834, used as they are: `messageTranslations`, `turnOffWarning`, `statusChanged`, `nodeName`.

### When a switch to an `ownerRun` provider went back
Today's `lastSwitch` has `reason`, one English text that tells the owner to sign in. For an `ownerRun` target that was not `joined` in time it also gets `cause: {code, server, port}`, taken from the last role status before the provider is turned off. The dialog shows the sentence for the code; without a `cause` it shows `reason` as today. `reason` itself is then only "{to} did not start within 60 s."

| `code` | From | English | 中文 |
| --- | --- | --- | --- |
| `noAnswer` | role `problem` | {server} does not answer, so {node} uses {from} again. Check that {server} is on, then switch again. Did its address change, or was this computer removed there? Turn {from} off, turn {to} on, and join with a new code. | {server} 没有响应，因此 {node} 已恢复使用 {from}。请检查 {server} 是否开机，然后重新切换。它的地址变了，或者这台电脑在那里被移除了？请关闭 {from}，打开 {to}，然后用新的加入码加入。 |
| `portInUse` | role `problem` | Another program uses UDP port {port}, so {node} uses {from} again. Quit that program, then switch again. To change the port instead, turn {from} off and turn {to} on. | 另一个程序占用了 UDP 端口 {port}，因此 {node} 已恢复使用 {from}。请退出该程序，然后重新切换。如果要更改端口，请关闭 {from}，然后打开 {to}。 |
| `notStarted` | anything else | {to} did not start, so {node} uses {from} again. Switch again. | {to} 没有启动，因此 {node} 已恢复使用 {from}。请重新切换。 |

Turning one provider off and the other on by hand has no 60 s limit, so there is time to enter a code. The approved screens have no text for this case; these keep their words.

## C6. The node's new routes
| Route | Who | Answer |
| --- | --- | --- |
| `POST /rest/private-network/phones {device?}` | owner | `{device, qrText, expiresAt}`, `no-store`; opens the 30 minutes for that phone, unless it is paired already; 409 `{code: "notServer" \| "noAddress"}`. For `noAddress` Phone Setup says "This computer's internet address was not found" with Open {name} |
| `GET /rest/private-network/phones` | owner | `{server: {name, here, port} \| null, phones: [{device, name, onNetwork, paired}]}` |
| `GET /rest/remote-access/added-phone` | exempt | `{name}` (this node) for a phone just added; anyone else gets the 404 that `/rest/remote/info` gives when the node is not visible |
| `POST /rest/remote-access/added-phone` | the same | `{mobileUrl}`: an **ordinary pairing link** at this node's VPN address, way to connect `vpn`, single use, 5 minutes; the phone app then does what it does after a scan today |

**One writer links a paired phone to its VPN device.** The paired phone's record gets one optional field, `privateNetworkDevice {provider, device}`. `POST /rest/remote-access/pairing-exchanges` writes it: when the exchange arrives over the private network from a phone of this node's own VPN server, the route passes that device along. So it is the same for the ordinary link after the tap and for Phone Setup's usual code (the second step). The same call gives the device the phone's name.
- Not written for other providers, for a phone of a server elsewhere, or for a phone paired over Wi-Fi: this node could not act on it.
- `paired` = an active paired phone carries this device. It ends the 30 minutes.
- Remove revokes what carries the device. Access the same phone got earlier another way, such as over Wi-Fi, stays listed under Connected phones and is revoked there.
- Existing records lack the field and stay valid: no migration.

The node takes the phone's identity from the caller line, never from the request. The 30 minutes are kept in memory, like today's pairing codes.

## C7. The node's local control socket (for the cloud command)
`vpn-start {"port": 51820 | null, "address": "203.0.113.7" | null}\n` → one JSON line, answered at once; the launcher repeats it every second. `null` keeps what is set, or takes 51820 and the found address. Values given are applied also to a VPN that runs already.
- `{"state":"installing"}` or `{"state":"starting"}`
- `{"state":"running","joinCode":"abvpn_…","expiresAt":"…","port":51820,"address":"…"}`
- `{"error":"PROVIDER_ON" | "MEMBER" | "PORT_IN_USE" | "PORT_INVALID" | "ADDRESS_INVALID" | "NO_ADDRESS" | "FAILED","message":"…"}`

After `NO_ADDRESS` the launcher says: run it again with `--address <public address>`; after `ADDRESS_INVALID`: check `--address`. A node that answers `UNKNOWN_REQUEST` is too old: the launcher says to update it, as for access codes.

The program inside a container can't see that the port is taken on the server itself. The launcher finds that out, before it touches the container (`design-spec.md`, Launcher).

## C8. The page, the server part and the program
The page calls an action by name; the server part passes it on and gives back the program's answer unchanged. Every answer is data. A refusal is `{refused: "<code>", …}` and changes nothing; the page holds the sentence for each code. The program sends the event `changed` whenever the answer of `page` changes; the page asks again every 2 s while it is open.

### The answer of `page`
One of four, by `state`:
- `{"state":"new","canStart":true}` and `{"state":"starting"}`. `canStart` is false when `host()` says `inWindowsApp`
- `{"state":"member","server":"Home Mac","port":51820,"ip":"10.94.0.2","answers":true}`
- a server:

| Field | Meaning |
| --- | --- |
| `address`, `port` | what codes carry now; `address` null when not found |
| `addressKind` | `ip` or `name` |
| `domainUpdate` | null, or `{provider, updateAddress, user}`; never the password |
| `localAddress` | for the router line; null when unknown |
| `placement` | `container` when the node says so, else `cloud` when the public address is on one of this computer's own interfaces, else `home` |
| `onMac` | the program runs on macOS itself (not in a container there): the port note then says what macOS may ask |
| `portProven` | a device has connected from outside on this port |
| `problem` | null or one of the table below |
| `devices[]` | `{id, kind, name, state, lastSeenAt}` |
| `lastCode` | null, or `{id, expiresAt, joined}`: the newest join code and the name of who used it |

```json
{"state":"server","address":"203.0.113.7","addressKind":"ip","port":51820,"domainUpdate":null,"localAddress":"192.168.1.20","placement":"home","onMac":true,"portProven":true,"problem":null,
 "devices":[{"id":"dev_21aa","kind":"computer","name":"Laptop","state":"connected","lastSeenAt":"2026-12-24T10:00:00Z"},{"id":"dev_90bc","kind":"phone","name":"Pixel 9","state":"old","lastSeenAt":null}],
 "lastCode":{"id":"c_1","expiresAt":"2026-12-24T10:30:00Z","joined":"Laptop"}}
```

A device's `state`, first match wins:

| `state` | When | Words on the page |
| --- | --- | --- |
| `moving` | a computer whose connection was open at the last change of address or port and that has not confirmed it yet, for 2 minutes at most | Reconnecting… |
| `old` | `knows` differs from the current address and port | Old address |
| `new` | never connected | Not connected yet |
| `connected` | `online` as in C4 | Connected |
| `away` | otherwise | Last seen … |

### Conditions, one table for every reader
Role `state` answers one question: is this node on its VPN at its address? A server with a wrong public address still is. First match wins.

| Condition | `problem` | Role `state`; `machine` | Card line; ready |
| --- | --- | --- | --- |
| not set up | – | `notJoined`; none | none; no (`needsSetup`) |
| starting | – | `unreachable`; none | Starting…; no |
| server, UDP port taken | `portInUse` | `unreachable`; none | The VPN is not running.; no |
| server, no public address | `noAddress` | `joined`; `10.94.0.1` | The VPN needs this computer's internet address.; no |
| server, on another network | `anotherNetwork` | `joined` | Devices can't reach this computer.; no |
| server, address changed by itself | `addressChanged` | `joined` | Devices can't find this computer.; no |
| server, name not updated | `domainRefused`, `domainUnreachable` | `joined` | The VPN runs on this computer.; yes |
| server, fine | null | `joined` | The VPN runs on this computer.; yes |
| member, server answers | – | `joined`; its ip | On the VPN of {server}.; yes |
| member, server silent | – | `unreachable`; none | {server} does not answer.; no |

- Role `problem` is set in the two `unreachable` rows only: `portInUse` for a server, `noAnswer` for a member. While starting it is null.
- `anotherNetwork`: both network ids are known, they differ, and the present public address differs from `home.publicAddress`. This holds for a found and for an entered address: while the ids differ the program asks for the public address whatever the address is (D-9). An unknown id (container, most cloud servers) never means this; nor does an unknown public address, here or in `home`. A lookup that fails on the same network keeps the last answer. While it holds, no domain update is sent and the address is left alone. Saving an address there makes that network the home.
- **Which network a lookup belongs to.** The program has no clock of its own for lookups: each report starts one, when one is due (D-9). Its result belongs to that report's network.
  - An address that is the same as before, or the first one ever, counts at once. "Before" means the saved home address (`home.publicAddress`, or the found address when no home network is known), not what the last lookup showed.
  - A **changed** address counts only when the next report names the same network as the report that started the lookup. The next report is one that comes after the lookup's answer. If it names another network, the result is dropped and that report's own lookup decides.
  - The lookup made when an address is saved (`start`, `setAddress`) counts at once: it sets the home and checks the domain provider. A changed address still waiting is dropped then.
  - Only an address that counts, on the home network (`home.networkId`, or no known home network), renews `home.publicAddress`, replaces a `found` address or is sent to the domain provider. `anotherNetwork` may use the present report's lookup at once, because it changes nothing.
  - After a start nothing is looked up before the first report. So a server that wakes or starts elsewhere keeps its home address in every order of events.
- `addressChanged`: `changedFrom` is set and a device has an old address. Without devices the new address is taken silently.
- An address lookup that fails changes nothing, except that a server that never had an address has `noAddress`.

### Actions
| Action | Input | Answer | Refusals |
| --- | --- | --- | --- |
| `start` | `{port?, address?}` | `page` | `PORT_INVALID`, `ADDRESS_INVALID`, `ALREADY_SET_UP`, `CANNOT_START` (`canStart` is false) |
| `join` | `{code}` | `page` | `CODE_WRONG`, `CODE_EXPIRED`, `CODE_USED`, `CODE_OWN`, `CODE_OTHER {name}`, `NO_ANSWER {server, port}`, `ALREADY_SET_UP` (this computer is a server). Until the new server has answered, the old membership stays |
| `leave` | – | `page` | `NOT_MEMBER` |
| `addComputer` | `{device?}` | `{id, code, expiresAt}` | `NO_ADDRESS`, `NO_DEVICE` |
| `makeFile` | `{name}` or `{device}` | `{fileName, content}` | `NAME_MISSING`, `NO_ADDRESS`, `NO_DEVICE` |
| `remove` | `{device}` | `page` | `NO_DEVICE` |
| `setAddress` | `{address, port, domainUpdate: null \| {provider, updateAddress?, user, password?}}` | `page` | `ADDRESS_INVALID`, `PORT_INVALID`, `FIELDS`, `DOMAIN_REFUSED`. `domainUpdate` needs a domain name as `address`, else `FIELDS`. No password keeps the stored one, only for the same provider, update address and user. A provider that does not answer: saved, problem `domainUnreachable` |
| `retry` | – | `page` | – (opens the UDP port again) |
| `localHost` | what `host()` gives | `{}` | from the server part only, not a page action. A **report**: at start, every 60 s whether changed or not, and right before each `start` and `setAddress` |

`provider` is `strato`, `noip`, `dynu` or `other`; only `other` has `updateAddress`. The program knows each provider's address, the page its name.

**In the Windows app** (`canStart` false) the page shows, in place of Start and its text (new text; the approved screens don't have this case):

| Key | English | 中文 |
| --- | --- | --- |
| `windowsTitle` | Start the VPN on another computer | 请在另一台电脑上启动 VPN |
| `windowsText` | AutoByteus on Windows can join a VPN, but can't run one yet. Start it on a Mac, a Linux computer or a cloud server, then join it here. | Windows 上的 AutoByteus 可以加入 VPN，但暂时还不能运行 VPN。请在 Mac、Linux 电脑或云服务器上启动，然后在这里加入。 |

"On a cloud server?" and Join stay as they are. `CANNOT_START` shows the same sentence.

**On a Mac** (`onMac`), while the port note stands (new texts; macOS asks at the first connection, not at Start):

| Key | Where | English | 中文 |
| --- | --- | --- | --- |
| `portMac` | in the note, after "The first device that connects shows that it works." | This Mac may then ask whether “autobyteus-vpn” may accept incoming connections. Click Allow. | 这台 Mac 届时可能会询问是否允许“autobyteus-vpn”接受传入网络连接。请点按“允许”。 |
| `helpMac` | first line under "A device doesn’t connect?" | On this Mac, look in System Settings → Network → Firewall → Options: “autobyteus-vpn” must be allowed. | 在这台 Mac 上，查看“系统设置 → 网络 → 防火墙 → 选项”：必须允许“autobyteus-vpn”。 |

**One key, one row.** A code made for a device (New code) is refused with `otherDevice` when the joining computer's key already stands in another row. The code stays unused and nothing changes. Page: "This code is for {name}. Paste it on that computer." / "此加入码是给 {name} 用的。请粘贴到那台电脑上。" (new text; the approved screens don't have this case). A computer the server does not know takes the row, as when a computer was set up again.

On a node that is not a server, an action for servers answers `NOT_SERVER`. Anything unexpected is an error without details; the page says "That did not work. Try again."

## Examples
```json
{"role":"server","id":"dev_7c1e","name":"Home Mac","privateKey":"…","port":51820,"address":"203.0.113.7","addressSource":"found","changedFrom":null,"home":{"networkId":"gw_0f3a","publicAddress":"203.0.113.7"},"outsidePort":null,"domainUpdate":null,
 "devices":[
  {"id":"dev_21aa","kind":"computer","name":"Laptop","publicKey":"…","ip":"10.94.0.2","knows":"203.0.113.7:51820","lastEndpoint":"198.51.100.4:61022","lastSeenAt":"2026-12-24T10:00:00Z"},
  {"id":"dev_90bc","kind":"phone","name":"Pixel 9","publicKey":"…","ip":"10.94.0.3","knows":"203.0.113.7:51000","lastEndpoint":null,"lastSeenAt":null}]}
```
The phone's `knows` differs from the current port, so its row says "Old address". Role `status` of a joined computer:
```json
{"state":"joined","message":"","machine":{"name":"Laptop","ip":"10.94.0.2","id":"dev_21aa","account":null},"range":"10.94.0.0/24","server":{"name":"Home Mac","here":false,"port":51820}}
```

## Walked against the use cases
| Use case | Reads and writes | Served? |
| --- | --- | --- |
| UC-001 cloud command | C7 → `start`, `page`, `setAddress`, `addComputer`; no address found → `--address`; port taken on the server → the launcher's check | Yes (AR-004, AR-011) |
| UC-002 start at home; port taken | `start`, `page.problem`, `retry`, `setAddress` | Yes: C8 |
| UC-002 on Windows: no Start; join, then a phone reaches it | `host().inWindowsApp` → `page.canStart`; `CANNOT_START` | Yes (DEC-012) |
| UC-003 domain name, wrong password, provider silent | `setAddress`; `refused` is kept, so a wrong password is not sent again | Yes: C8 |
| UC-004 join, used, expired, own code, another device's code, no answer | `join`, `lastCode.joined`; C2, C4 | Yes (join run; another device's code: CR-945-03) |
| UC-005 one scan; later than 30 minutes; an older phone app | `addPhone`, C6; the usual code is linked by the same writer | Yes: writer moved to the exchange (AR-001) |
| UC-005 on a member | `server.here`, `name` | Yes |
| UC-006 file | `makeFile`, `saveFile` | Yes |
| UC-007 remove | `remove` → `deviceRemoved` → `privateNetworkDevice` | Yes |
| UC-008 restart, new address, laptop elsewhere, in both orders of report and lookup | `lastEndpoint`, C4 `ping`, `changedFrom`, `home`; reports | Yes (restart run; elsewhere: CR-945-02) |
| UC-011 a name that a computer can't resolve, alone or with a new port, then corrected | `lastAnswered`, order to try | Yes (DEC-014, AR-019) |
| UC-009 stop, switch, remove; switch back while set up | the conditions table; `server.devices`; `last-known.json` | Yes: one rule (AR-005); the cause of a switch that went back (AR-012) |
| UC-010 other providers | nothing they lack is required | Yes |
| UC-011 new address, name or port | `setAddress`, `moving`, `old`, C4 `ack` | Yes (port run) |
