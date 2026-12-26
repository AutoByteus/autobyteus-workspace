# Design Spec — autobyteus-951: connecting a phone over AutoByteus VPN

## Solution And Approval Basis
- Solution revision: `SR-007` (SR-005 with the architecture review's rounds 1 and 2 answered). Requirements: `requirements-doc.md`, Approved (SR-004; the user's approval in advance, DEC-005).
- Behavior-defining supplement: the Product Designer's `ui-ux-spec.md`, merged as `cc9e01d7` of `autobyteus-web-design`: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-vpn-path-951/ui-ux-spec.md`. Pictures: `visual-references/` beside it. Binding for words, states, order and layout. Added for this design, without a picture: one state (D-7), the iPhone share sheet's sentence (D-9), a sentence that no longer names Tailscale (D-10).
- User approval of the design: not required. The architecture review's Pass is enough (`DESIGN.md`).
- Design status: `Ready`. Evidence: `investigation-notes.md`, F-17 to F-25.
- Authorities read, 2026-12-25: `references/design-principles.md`; root `DESIGN.md`; `docs/design-cases.md` (index, first cases); `autobyteus-server-ts/docs/modules/{extensions,private_network}.md`; autobyteus-945's `design-spec.md` and `data-contract.md`.
- Conflicts between project and general principles: none found.
- File references: `personal` as merged into the branch (`92485b750e`); `ts:` = repository `AutoByteus/autobyteus-tailscale` at `316b242` (tag `vpn-v0.1.0`; local clone `/Users/normy/autobyteus_org/autobyteus-network`); `ext:` = `AutoByteus/autobyteus-extensions` at `3fead52`.

## Words
- **Program**: `autobyteus-vpn` (Go). **Server part**, **page**: the extension's `server/index.mjs` and `ui/`. **Core**: the AutoByteus node. **Unused phone**: a phone entry that never connected.

## Current-State Read
- Today Phone Setup (web) owns both codes: `VpnPhoneSetup.vue` → `POST /rest/private-network/phones` → core's `PrivateNetworkPhones.add` → role action `addPhone` → program. Core also opens the 30 minutes in which the phone gets the one-tap offer (`waiting`), and `list()` joins the program's phones with the paired ones.
- The extension's page has "Add a phone" and "New code", but both only send the owner to Phone Setup (`openPage: "phoneSetup"`, with `device`).
- The page asks the program for `page` every 2 s, so it knows who is on the VPN. It does not know whose AutoByteus is connected: that is core's.
- The program reuses the one unused entry for the next new phone, keeps it for ever, names every new phone "Phone" and takes any name twice (`ts:internal/vpn/server/devices.go`).
- The phone apps look for the computer that added them only on the node list. "Can't reach" and the scan never look (`MainActivity.kt`, `AppShellCoordinator.swift`).

## Intended Change
The WireGuard code moves to the extension's page, with everything that belongs to it. Phone Setup keeps AutoByteus's code and says which step comes next. The phone apps recognise a wrong scan and give advice that fits the connection.

## Change Scope
- In scope: UC-001 to UC-008, in four places: program, extension, AutoByteus (node, web app, both phone apps), documents. Beta release (REQ-010).
- Derived consumers of changed shapes: see "Data Contract", column Read by. All readers of `phones`, `addPhone` and `page.devices` are listed there.
- Left alone: join codes and files, addresses and domain updates, the other Phone Setup tabs (except where the Phone access switch stands), Tailscale and Your VPN, Manage Nodes (autobyteus-952), the launcher, pairing itself.
- Follow-ups: FU-001, FU-002.

## Task Size And Architectural Risk
- Size: `Large`. Three repositories, five programs (Go program, extension, node, web app, two phone apps).
- Risk: `High`. It changes the extension contract, which is frozen across versions, and moves the place where a phone's one-time offer is opened.
- Escalation: a need for a further contract field, or for core to know a WireGuard key, comes back to the Solution Designer.

## Architecture Investigation Evidence
| Evidence | Observation | Supports |
| --- | --- | --- |
| F-17 | `ctx.privateNetwork.deviceRemoved(id)` is the existing way for the server part to tell core about a device | D-1 |
| F-18, `evidence/SD-02` | Program trial with real WireGuard handshakes: lifetime, dropping, names, states | D-3, D-4 |
| F-19, `evidence/SD-02` | A code drawn from rows in the sandboxed page reads back exactly, 208 px at 1x and 2x | D-2 |
| F-20 | After "New code" the program calls the phone up to date at once, although it still has the old code. In the page, link and panel show only for "Old address", so they would vanish | D-4 |
| F-21 | An update of an extension is offered, never made by itself; an extension that needs a newer contract stays at its old version on an older AutoByteus | D-6, D-7 |
| F-22 | `extensionsStore.refresh()` does not bind the store to the window's node, so a later `open()` resets it, `openPages` included (F-12's cause) | D-8 |
| F-23 | Pasted or shared text that is no pairing link lands in "Type an address": a WireGuard configuration would show its key there. On the iPhone the share sheet is a program of its own; it shows shared text and keeps it for the app before the app sees it | D-9 |
| F-24 | A private address says little: `10.x` and `172.16–31.x` are used by home networks and by other VPNs | D-10 |
| F-25 | autobyteus-952 has documents only so far; it plans no change in this ticket's files | overlap |

## Use Cases And Production Paths
| UC | Now | Target | Spines |
| --- | --- | --- | --- |
| UC-001 new phone | both codes in Phone Setup | page → server part → program; core is told; Next → Phone Setup's code | DS-1, 2, 3 |
| UC-002 Phone Setup first | small link | Phone Setup's sentence and button from each phone's state | DS-3 |
| UC-003 WireGuard code scanned in AutoByteus | "isn't an AutoByteus QR code" | recognised; offer, or what to do | DS-4 |
| UC-004 old Tailscale connection | advice always names Tailscale | offer first; advice by the kind of address | DS-5 |
| UC-005 port never reached | shown as if all were well | the page's warning, from `portProven`, which exists | DS-1 |
| UC-006 new code | in Phone Setup | in the phone's row; Next if AutoByteus was never connected | DS-1 |
| UC-007 list | two "Phone", unused ones stay | the program's two rules | DS-6 |
| UC-008 joined computer | shows AutoByteus's code | the same, new words | DS-3 |
| UC-009 other ways | — | passing through; both apps' "Can't reach" for them follows D-10 | DS-5 |

## Decisions
| ID | Decision | Reason; rejected |
| --- | --- | --- |
| D-1 | The page calls its server part's `addPhone`; the server part asks the program, then tells core `phoneAdded(device)`. Core opens the 30 minutes and never sees a WireGuard key again | The same direction as `deviceRemoved`. Rejected: the page asks the app, the app asks core, core asks the server part: three more hops for the extension's own code, and a new bridge message |
| D-2 | The program draws the code and returns it as rows of `0` and `1`; the page makes one SVG path of it (4 modules of white around it) | The key leaves the program only as the picture. `rsc.io/qr` (BSD, no dependencies). Rejected: the app draws it for the page (a frozen addition for something the extension can do itself); an own encoder in the page |
| D-3 | A phone's code has an end, 30 minutes, kept with the phone (`codeUntil`), cleared by the first handshake with that code's key. An unused phone is dropped when its code is replaced, has ended, or carries an old address or port | One rule for REQ-007, in the program, which alone knows the keys. A phone that connected once is never dropped |
| D-4 | A phone whose latest code nobody used yet is `old`: it still has the old one. An unused phone is always `new` | F-20: row, link and Phone Setup then say what is true, also when the owner closes the panel without scanning |
| D-5 | "Connected" in AutoByteus stays core's fact. The server part adds `paired` to each phone of `page` from `ctx.privateNetwork.connectedPhones()` | One owner. Rejected: a copy in the program |
| D-6 | Contract version 8, extension 1.1.0. An older AutoByteus shows "Needs a newer AutoByteus" and keeps 1.0.0 | With 1.1.0 on it, the page would find no `phoneAdded`, and its Phone Setup would make a second WireGuard code |
| D-7 | New AutoByteus with extension 1.0.0: Phone Setup's tab asks to update the extension. Text: "Update {name} first. After that, phones are added on its page." / "请先更新 {name}。之后在它的页面上添加手机。"; button "Open {name}", where Update stands. Only on the computer that runs the VPN | Without it the two pages would send the owner back and forth: 1.0.0's "Add a phone" opens Phone Setup. Rejected: keeping the old tab for 1.0.0, a second way that brings back the very problem. 1.0.0 was only ever published for the betas; core and the app change together (`DESIGN.md` rule 9), so nothing keeps the old call alive. The message `openPage` with `device` is still accepted; `device` is no longer used |
| D-8 | A link opens the extension's settings through the address, `add=phone` or `renew=<device>`, read once by the page's frame and sent to the page as `open` in its first message. The store binds to the window's node at every read | Reloading or going back makes no new code. F-22 |
| D-9 | A WireGuard configuration is recognised before anything else, however it came in (scan, paste, share, `autobyteus://…?input=`), and only as yes or no. On the iPhone `SharedTextAction` gets the outcome `wireGuardCode`, without text. The share sheet then keeps nothing, shows none of the text and says: "This code is for the WireGuard app. Scan it there and turn on its switch." | F-23; REQ-004. The words are the approved ones of UIS-004. Rejected: "nothing" and its sentence "couldn’t read text", which would be untrue |
| D-10 | The kind of a saved connection comes from its address: `10.94.0.0/24` VPN; `100.64.0.0/10`, `*.ts.net`, `fd7a:115c:a1e0::/48` Tailscale; `192.168.0.0/16`, `*.local` Wi-Fi; anything else, other `10.x` and `172.16–31.x` too, "Other address" | F-24: "Connect to the same Wi-Fi" would be wrong advice for another VPN's address. Nothing new is stored on the phone. The message of an open page that fails to load names no app either: "Check this phone’s network, and that the computer is on and awake." |

## Data Contract
Shown to the user: part of the result message; no answer needed (DEC-005).

### K1. The program's saved phone (`network.json`, `devices[]`)
| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `codeUntil` (new, may be missing) | until when the latest code waits for the phone; missing or null = the phone connected with it | program: set with each phone code, cleared at the first handshake with that key | program: D-3, D-4 |

### K2. Program ↔ server part
| Action | Answer | Change |
| --- | --- | --- |
| `addPhone {device?}` | `{device, expiresAt, qr: ["1110…", …]}`; refusals as today, `NOT_SERVER`, `NO_ADDRESS`, `NO_DEVICE` as the page's other actions name them | was `{device, qrText}`; it is a page action now |
| `phones` | `[{device, name, state: "old" \| "connected" \| "away"}]`, without unused phones | was `onNetwork` |
| `page` | `devices[].state` for a phone: `new` (never connected) → `old` (K1 or an old address) → `connected` → `away` | order and meaning, D-4 |

### K3. The extension contract, version 8 (part 4 and 5; all else as in version 7)
| Part | Addition | Written by | Read by |
| --- | --- | --- | --- |
| 4 `ctx.privateNetwork` | `phoneAdded(device): Promise<void>`: a code was made for this phone; it counts as just added for 30 minutes, unless its AutoByteus is connected already | the extension | core |
| 4 `ctx.privateNetwork` | `connectedPhones(): Promise<string[]>`: the device ids of the phones whose AutoByteus is connected to this node | core | the extension |
| 4 role action `phones` | `state` as in K2; required from version 8. `onNetwork` belongs to versions 6 and 7: core checks the answer by the extension's version, and still accepts theirs to find a caller's device while pairing | the extension | core |
| 4 role action `addPhone` | core no longer calls it, for any version | — | — |
| 5 first message | `open`: `{panel: "addPhone"}` or `{panel: "newCode", device}`, or absent | the app | the page |
| 5 `openPage` | `device` is ignored | — | — |

### K4. The page and its server part
`addPhone` gives K2's answer. `page` gives the program's answer with `paired: boolean` on each phone (D-5). The page keeps the panel's device id; everything it shows follows from the next answers of `page`:

| Panel | Condition, first match wins |
| --- | --- |
| Connected / back on your VPN | the device is `connected` and `paired` |
| On the VPN, Next | `connected`, not `paired` |
| The code, waiting | in the list, `new` or `old`, and `expiresAt` not passed |
| Left the VPN | `away` |
| Expired | not in the list, or `expiresAt` passed |

A panel that said Connected stays so until it is closed. The list of devices leaves out phones that are `new`.

### K5. The node's routes for its own web app
| Route | Now |
| --- | --- |
| `GET /rest/private-network/phones` | `{server: {name, here, port} \| null, outdated: boolean, phones: [{device, name, state, paired}]}`. `outdated`: this computer runs the VPN and its extension is older than version 8; `phones` is then empty |
| `POST /rest/private-network/phones` | removed |

### Examples
```json
{"id":"dev_74","kind":"phone","name":"Phone","publicKey":"…","ip":"10.94.0.3","knows":"203.0.113.7:51820","lastEndpoint":null,"lastSeenAt":null,"codeUntil":"2026-12-25T10:30:00Z"}
```
```json
{"server":{"name":"Home Mac","here":true,"port":51820},"outdated":false,"phones":[{"device":"dev_74","name":"Pixel 9","state":"connected","paired":true},{"device":"dev_6b","name":"Pixel 9 (2)","state":"old","paired":true}]}
```

### Validation
| UC | Step | Reads → writes | Served? |
| --- | --- | --- | --- |
| UC-001 | add, scan, on the VPN | `codeUntil` → cleared; `page` new → connected | Yes, run |
| UC-001 | one tap | `phoneAdded` → `waiting`; `added-phone` as today → `paired` | Yes; read in the code, `add()` did the same |
| UC-001 | code never used; three codes, one used | dropped; key refused | Yes, run |
| UC-002 | each of Phone Setup's five sentences | `state`, `paired` | Yes; the trial changed `old` (D-4) |
| UC-005 | the port is changed in the panel | unused phone dropped, new code | Yes, run |
| UC-006 | new code, closed without scanning, opened again | `old` until used | No at first; D-4 |
| UC-006 | app connected or not | `paired` | Yes |
| UC-007 | two phones say the same name, one says it twice | "Pixel 9", "Pixel 9 (2)" | Yes, run |
| UC-008 | joined computer | `server.here` false | Yes |
| 1.0.0 with the new app | | `outdated` | Yes (D-7) |

Run: `evidence/SD-02-phone-codes.txt` (`probes/phone-codes/`). The program's own tests that read `qrText` failed with the trial's patch, as expected; they change with the contract.

## Persisted Data
`Directly Usable — No Migration`. `network.json` gets one optional field. A file of 0.1.0: a phone that connected has no `codeUntil` and is up to date; one that never connected has none either and is dropped at the first look (REQ-007, "an unused phone entry may be dropped"). Two phones that have one name already: when the server opens the file, the later one gets the number. Paired phones and saved connections on the phone are unchanged.

## Spines
**DS-1 (primary) A phone's WireGuard code.** Owner: the extension's page for the panel, the program for the code.
`"Add a phone" / "New code" (page) → action addPhone (server part) → AddPhone (program: drops the unused phone, makes entry and key, draws) → server part: ctx.privateNetwork.phoneAdded(device) → PrivateNetworkPhones.added (core) → answer → page draws, then follows page`
If telling core fails, the action fails and the page says "That did not work. Try again."; the code that nobody saw is replaced by the next.

**DS-2 (return, at DS-1's page) The next step.** `phone connects → program (codeUntil cleared, connected) → page's 2 s question → "On your VPN" → Next → {openPage: "phoneSetup"} → /nodes?nodeTab=phoneSetup&way=vpn → DS-3`. If the owner taps Connect on the phone instead: core pairs → `connectedPhones` → the panel ends with "Connected".

**DS-3 (primary) Phone Setup's tab.** Owner: `VpnPhoneSetup.vue`. `GET phones every 2 s while the tab is open → vpnPhoneStep(phones) → sentence and button → Show QR code: phoneAccessStore.showCode (as today) → scan → paired → "Connected"`. Its buttons "Add a phone" and "New code" go to `/settings?section=extensions&extension=<id>&add=phone` or `&renew=<device>` → DS-7.

**DS-4 (primary) A WireGuard code in the phone app.** Owner: `NodeConnectionFlow`. `scan / paste / share / link with input → NodeConnectionFlow.connect → isWireGuardCode → Screens.showWireGuardCode → VpnGuide.next → not on the VPN: "This code is for the WireGuard app" | on it: looking (3 s at most) → offer | "One more code to scan"`. Back from another app: the same question again.
On the iPhone, shared text meets `SharedTextAction.classify` first, in two programs:
- the share sheet: `ShareViewController → classify → wireGuardCode → the sentence of D-9`. The spine ends there. No `PendingSharedInput` is stored, the preview stays hidden.
- the app, for a link with `input` (and text the sheet kept before): `AppShellCoordinator.handleShared → classify → wireGuardCode → NodeConnectionFlow.connect`, then as above.
Android's share goes straight to `NodeConnectionFlow.connect`.

**DS-5 (primary) Can't reach.** Owner: `NodeConnectionFlow` for the attempt, `VpnGuide` for what is shown. `attempt fails, nothing answered → on our VPN? → looking → offer | reason from (kind of address, on our VPN)`. A refusal that is an answer (Phone access off, an error status) is shown at once, as today. Back from another app: the last attempt is repeated once.
**The end of a look (DS-4, DS-5).** A change of the screen ends a running look, unless the look itself causes the change. One place in each app: `leaveCurrentScreen` in Android's Activity, for every screen and not only the list; `setRoot` and opening the scanner in the iPhone's coordinator. A look reports "Looking" inside its own call; showing that must not end it, and a test covers it.
**The iPhone's scanner lies over the screen (DS-4, DS-5).** Owner: `AppShellCoordinator`, which opens and closes it. While it is open, nothing changes below: no look, no repeated attempt, also when the app comes back from another app. When it closes without a code (closed by the user, or no camera, then after that message is closed), the coordinator makes up for it:
- below is the node list or "Looking": the list looks again, the guide asks the same question again;
- below is a guide screen that already shows its answer: it stays, unless the app came back from another app meanwhile; then what that return does happens now.

A code or the demo replaces the screen, so nothing is made up for. Android's scanner is a screen of its own; closing it draws the list, which looks again as today.

**DS-6 (bounded local, program; at DS-1's program node and once a second) Unused phones.** `watch → note handshakes (clear codeUntil) → drop unused phones that ended or carry an old address`.

**DS-7 (primary) Opening the panel from another page.** Owner: `ExtensionPageFrame.vue`. `address → ExtensionsManager opens the card's settings → frame loads → read add / renew once, take them out of the address → first message with open → page starts DS-1`. Only the frame of the extension named in `extension=` reads and removes them; other open pages leave them alone. The page asks for `page` first and opens the panel only where its own button would: not for a device that is gone, on a computer that runs no VPN, or while the port is in use or another network is in the way.

## Ownership Map
```text
Server (ts:internal/vpn/server/{devices,view,watch}.go; existing, modified)
- Decides: which phones exist, their names (After: unique), when a code ends (After), each phone's state
- Holds or writes: network.json. After: codeUntil
- Does not own: whether AutoByteus is connected (core); any sentence

codes.DrawQR (ts:internal/vpn/codes/qr.go; planned)
- Decides: how a code is drawn (level M, rows)

Server part (ext:private-network-autobyteus/server/index.mjs; existing, modified)
- Decides: nothing new. After: asks the program, tells core, adds paired
- Does not own: codes, windows. It logs outcomes only, never an answer

Page (ext:private-network-autobyteus/ui; existing, modified)
- Decides: which panel state shows (K4), the words
- Holds: the panel's device id and expiresAt, in memory
- Does not own: the drawing's content, AutoByteus's code

PrivateNetworkPhones (autobyteus-server-ts/src/private-network/private-network-phones.ts; existing, modified)
- Decides: which phone counts as just added and for how long; the phone's link; who is paired
- Now: add() makes the code through the role. After: added(provider, device) only opens the window; connectedPhones(provider)
- Does not own: WireGuard codes, any more

VpnPhoneSetup (autobyteus-web/components/settings/phone; existing, modified)
- Decides: when to ask, when a phone that connected is named. After: no WireGuard code
- vpnPhoneStep (utils/phoneAccess/vpnPhoneStep.ts; planned): the first true row of the design's table, pure

ExtensionPageFrame (existing, modified): what another page asked its page to open, once
extensionsStore (existing, modified): belongs to one node's list. After: binds at every read

NodeConnectionFlow (both apps; existing, modified): the attempt; what kind of text came in
VpnGuide (both apps; planned): from "on the VPN", the offer and the kind of address to the screen to show
ConnectionWay (both apps; planned): the kind of an address
AddedNodeOffer (both apps; existing, modified): the one look for the computer. After: also says "not on the VPN"
SharedTextAction (iPhone; existing, modified): what shared text is, for the share sheet and the app. After: also a WireGuard code
```

## Off-Spine Concerns
| Concern | Serves | Where |
| --- | --- | --- |
| Drawing | program | `codes/qr.go` |
| Recognising a WireGuard configuration | `NodeConnectionFlow` | `WireGuardCode`, both apps: a line `[Interface]`, and a `PrivateKey` line; nothing else is read or kept |
| Opening WireGuard, its store page | Activity, coordinator | `AndroidExternalActions`, `ExternalActions` |

## Reuse Check
| Need | Found | Decision |
| --- | --- | --- |
| Tell core about a device | `deviceRemoved` (`server-part-host.ts:34`) | Extend beside it |
| Who is paired | `PairedDeviceService.privateNetworkDevicesOf` | Reuse |
| Lifetime of a code | `codeLife`, join codes (`ts:server/codes.go:15`) | Reuse the constant |
| Port instructions, Change the port, folds | the page's `portNote`, `portForm` | Reuse in the panel |
| Look for the computer, 3 s limit | `AddedNodeOffer` on both apps | Extend: its state `NotOnVpn` / `notOnVPN`, apart from "on it, no offer". The node list shows both as today, nothing |
| What shared text is, iPhone | `SharedTextAction` | Extend (D-9) |
| Kind of an address on the phone | none (only "contains :", scheme) | New, `ConnectionWay` |
| QR library in the program | none | New dependency, with its notice |

## Ownership Overlap Check
| Item | Owners | Verdict |
| --- | --- | --- |
| 30 minutes of a code (program) and of "just added" (core) | `codeLife`; `ADDED_PHONE_WINDOW_MS` | Separate: one ends a key's entry, the other an offer of access. Core must not let an extension choose how long its offer lives |
| Is the phone up to date? | program's state; Phone Setup; page | One owner: the program. Both readers use `old` |
| Paired | core; page | One owner: core (D-5) |
| Name of a phone | program (unique, VPN list); paired record (Connected phones) | Separate, as today: the record keeps the phone's own name |
| Which button helps | Phone Setup (`vpnPhoneStep`); page (row link "Connect AutoByteus") | Separate subjects: one tab for all phones, one row for one phone. Both read the same two facts |
| When to look for the computer | node list; `VpnGuide` | One owner of the look, `AddedNodeOffer`; one look at a time, as its generation rule already does |

A second pass found nothing new.

## Dependencies
| From | To | Used by | |
| --- | --- | --- | --- |
| page | server part's actions, first message | DS-1, 7 | Allowed |
| server part | program; `ctx.privateNetwork` | DS-1 | Allowed |
| core | the role's `phones` | DS-3 | Allowed |
| core | role `addPhone` | — | Forbidden (removed) |
| `phoneAdded`, `connectedPhones` in core | any extension action | — | Forbidden: the server part waits for them inside its own action |
| web app | a WireGuard code, `qr` | — | Forbidden |
| `VpnGuide` | `AddedNodeOffer`, `ConnectionWay` | DS-4, 5 | Allowed |
| `SharedTextAction` (iPhone) | `WireGuardCode` | DS-4 | Allowed, both in `AutoByteusMobileCore` |
| `VpnGuide` | `AddedNodeSource`, `AddedNodeFinder` | — | Forbidden: `AddedNodeOffer` says whether the phone is on the VPN |
| `vpnPhonesStore`, `vpnPhoneStep`, `VpnPhoneSetup.vue` | `types/vpnPhones.ts` | DS-3 | Allowed |
| `utils/phoneAccess` | any store | — | Forbidden: stores import it already, so it would close a cycle |
| `NodeConnectionFlow` | `VpnGuide` | — | Forbidden: it names the outcome to its `Screens`; Activity or coordinator asks the guide |

Contract shared at runtime: the extension contract, owner `autobyteus-server-ts/docs/modules/extensions.md`. No new process-wide binding; the two functions join the context that exists.

## Interfaces
| Interface | Identity | Notes |
| --- | --- | --- |
| `phoneAdded(device)`, `connectedPhones()` | device id; the calling extension is bound by core, as for `deviceRemoved` | `phoneAdded` for a device that is not one of the network's phones only opens a window nobody can use: the caller line must carry that device |
| `PrivateNetworkPhones.added(provider, device)` | both | nothing to do for a paired phone |
| `vpnPhoneStep(answer)` → `{kind, phones}` | — | pure; also `outdated` and `elsewhere` |
| `VpnGuide.afterWireGuardCode(show)`, `VpnGuide.cantReach(attempt, show)` | the attempt's name and address | results: `UseWireGuard`, `Looking`, `Offer(name)`, `OneMoreCode`, `CantReach(reason)` |

## File Mapping
**Program (`ts:`)**, released as `vpn-v0.2.0`
| Path | Change | |
| --- | --- | --- |
| `internal/vpn/state/state.go` | Modify | `CodeUntil`; `Device.Old(current)`, the one meaning of "old", read by state and `address.AnyOld` |
| `internal/vpn/server/{devices,view,watch,server,env}.go`, `internal/vpn/address/keeper.go` | Modify | K1, K2; names made unique when the file is opened |
| `internal/vpn/codes/qr.go`, `go.mod`, `go.sum`, `tools/notices/main.go` | Add, Modify | D-2 |
| `internal/vpnprogram/{actions,program}.go` | Modify | refusals named as the page's; the drawing can be replaced in tests |
| tests beside them; `README.md` | Modify | start from `probe951_test.go` in the patch |

**Extension (`ext:`)**, 1.1.0
| Path | Change | |
| --- | --- | --- |
| `private-network-autobyteus/extension.json` | Modify | 1.1.0, contract version 8 |
| `…/server/index.mjs` | Modify | `addPhone` as a page action, `paired`, the program's pins |
| `…/ui/{page,texts}.js`, `index.html` | Modify | UIS-001, UIS-002; "Add a phone" and "New code" no longer leave the page |
| `scripts/lib/extension-package.mjs`, `tests/private-network-autobyteus.test.mjs`, `README.md` | Modify | version 8 |

**Node (`autobyteus-server-ts`)**
| Path | Change | |
| --- | --- | --- |
| `src/extensions/domain/extension-description.ts` | Modify | version 8 |
| `src/extensions/server-parts/server-part-host.ts`, `src/compositions/private-network-composition.ts` | Modify | the two functions |
| `src/private-network/private-network-role.ts` | Modify | `phones` with `state`; `addPhone`, `PhoneCode` removed; whether the provider is version 8 |
| `src/private-network/private-network-phones.ts` | Modify | `added`, `connectedPhones`, `list` with `outdated`; `add`, `AddedPhoneCode` removed |
| `src/api/rest/private-network.ts` | Modify | K5; the route table names no single route here, so it stays |
| `docs/modules/{extensions,private_network}.md`, `docs/features/remote_access.md` | Modify | |

**Web app (`autobyteus-web`)**
| Path | Change | |
| --- | --- | --- |
| `components/settings/phone/VpnPhoneSetup.vue` | Modify | UIS-003; the WireGuard code and its steps leave |
| `types/vpnPhones.ts` | Add | K5's `VpnPhone` and `VpnPhones`, as `types/remoteAccess.ts` for the route beside it |
| `utils/phoneAccess/vpnPhoneStep.ts` | Add | |
| `components/settings/phone/PhoneCodeBlock.vue` | Modify | the tab's own layout of the code (step, caption, lines, folds); the other tabs as they are |
| `components/settings/phone/PhonesPanel.vue` | Modify | the Phone access switch's place; `way=vpn` only, no `renew` |
| `stores/vpnPhonesStore.ts` | Modify | K5; `add` removed; its types move to `types/vpnPhones.ts` |
| `components/settings/ExtensionsManager.vue`, `extensions/ExtensionPageFrame.vue`, `services/extensions/extensionPageBridge.ts`, `stores/extensionsStore.ts` | Modify | DS-7, D-8 |
| `localization/messages/{en,zh-CN}/autobyteusVpn.ts` | Modify | the design's words; those of the old steps removed |
| `docs/remote_access.md` | Modify | |

**Phone apps**
| Android `…/mobile/` | iPhone | Change |
| --- | --- | --- |
| `connection/{WireGuardCode,ConnectionWay}.kt` | `AutoByteusMobileCore/{WireGuardCode,ConnectionWay}.swift` | Add |
| `shell/VpnGuide.kt` | `AutoByteusMobileCore/VpnGuide.swift` | Add |
| `connection/ConnectionDiagnosticMapper.kt` | `AutoByteusMobileCore/CantReachReason.swift` | Modify: the design's reasons; `offersTailscale` becomes the app to open |
| the same file, `pageLoadFailed` | `AutoByteusMobileCore/ConnectionDiagnostic.swift`, `webViewLoadFailed` | Modify: D-10's sentence |
| `shell/AddedNodeOffer.kt` | `AutoByteusMobileCore/AddedNodeOffer.swift` | Modify: `NotOnVpn` / `notOnVPN` |
| — (share goes to the flow) | `AutoByteusMobileCore/SharedText.swift`, `AutoByteusMobileShareExtension/ShareViewController.swift` | Modify: D-9. `SharedTextActionTests`: a configuration gives `wireGuardCode`, its message holds none of the text; the sheet stores only what `classify` allows to be kept |
| `shell/NodeConnectionFlow.kt` | `AutoByteusMobileCore/NodeConnectionFlow.swift` | Modify: DS-4; the attempt goes with a failure |
| `MainActivity.kt`, `ui/connect/CantReachScreen.kt`, `ui/start/{StartScreen,NodeRow}.kt`, `AndroidExternalActions`, `AndroidManifest.xml` (query for `com.wireguard.android`) | `AppShellCoordinator.swift`, `Connect/CantReachViewController.swift`, `Start/{StartViewController,NodeRowView}.swift`, `ExternalActions.swift` | Modify: UIS-004 to 007 |

**Documents**: `docs/private_vpn.md` (Add a phone; when a phone doesn't connect), `GLOSSARY.md` (*Added phone*: its code is made on the extension's page).

Keep: `AddedNodeFinder`, `PairingLinkParser` on both apps; `api/rest/remote-access.ts`; the pairing service.

## Removal Plan
| Item | Replaced by |
| --- | --- |
| Role action `addPhone` in core, `POST /private-network/phones`, `vpnPhonesStore.add`, `AddedPhoneCode`, `PhoneCode` | D-1 |
| `onNetwork` in core and web | `state` |
| `renew` in Phone Setup's address, `press.renew`, "back on your VPN" there | UIS-002 on the page |
| The texts `phoneVpn.step*`, `renew*`, `trouble*`, `asksForCode`, `onItAlready` and others that nothing reads any more | the page's texts |
| `qrText` in the program's answer | `qr` |

Legacy paths kept: none. Rejected compatibility: the old tab for extension 1.0.0 (D-7).

## Examples
| Topic | Good | Avoided |
| --- | --- | --- |
| Next step | `vpnPhoneStep([{old}, {connected, not paired}])` → "waits for AutoByteus" | conditions spread over the template |
| Telling core | the server part waits for `phoneAdded` before it answers the page | the page tells the app later; the phone is faster and gets no offer |
| Wrong scan | `isWireGuardCode(text)` → yes; the text is dropped | the text in a message, a log or the address field |

## Change Sequence
1. **Program**, with its tests from the trial. 2. **Extension**, against a local build of the program (its developer override). 3. **Node**, then **web app**. 4. **Phone apps**, independent of 1 to 3 except for the walk. 5. Documents. 6. Tests on the whole path. 7. Release.

**Release order** (`RELEASE.md` here and in `ext:`; the user's word for the beta is DEC-006, for the parts it needs too, REQ-010; **no stable**):
1. The program, `vpn-v0.2.0`; it touches no `v…` release. Its checksums go into the extension.
2. The contract number is read again right before the merge: if `personal` already has a version 8, ours becomes 9 in both repositories.
3. AutoByteus: merge, beta tag. Android APK and TestFlight come with the tag.
4. Then the extension package 1.1.0 and its catalog entry. In between, the new app with 1.0.0 shows D-7's sentence before an update can be found; so step 4 follows at once.
5. The released parts are checked together (AC-012). Notes name the path and "update AutoByteus VPN in Settings → Extensions".

AC-009, the first-time user's run, happens before step 1.

## Tradeoffs And Risks
| Risk | Handling |
| --- | --- |
| A phone that scanned a code but could not connect for 30 minutes (port closed) loses that entry; its tunnel stays dead in WireGuard | The page shows "The code expired." and New code. The amber box names the port at once, so this is rare. The help's lines stay correct |
| A renewed code still works after its 30 minutes | Harmless: the phone belongs to the owner, and the page shows it as back. The end only tells the page when to stop waiting |
| The one-tap offer needs Phone access, which is off on a new node | Unchanged, on purpose: only the owner turns it on. Next leads to "Turn on and show QR code" |
| The WireGuard app was not tried with the design | AC-001, AC-003, AC-008 use the real app on the Android emulator |
| The address changes by itself while a renewed code is on the screen | The panel waits on with the old address, at most 30 minutes. The row says "Old address", and New code helps |
| Two app windows add a phone at the same time | The later code wins; the first panel shows "The code expired." |
| A page answer is about 5 KB every time a code is made, none while waiting | no concern |

## Design Walk
| Walk | Result | What changed |
| --- | --- | --- |
| UC-001, one tap; scan with app 1.5.20; Phone access off | Pass | |
| UC-001, page closed after the scan, opened again | Pass | row link "Connect AutoByteus", Phone Setup row 1 |
| UC-001, address changes by itself while the code is shown | Fixed | an unused code with an old address is dropped, the panel says expired (D-3) |
| UC-002, five rows, several phones, joined computer, not ready | Pass | |
| UC-002, "New code" pressed in Phone Setup for a phone removed meanwhile | Fixed | the page opens nothing for a device that is gone (DS-7) |
| UC-003, scan, paste, share; on the VPN or not; back from WireGuard | Fixed twice | paste and share would have shown the key (D-9); the iPhone's share sheet would have shown and kept it (review, AR-001) |
| UC-003, UC-004, on the VPN without an offer, against not on it; the user leaves while the app looks | Fixed | `AddedNodeOffer`'s new state; the end of a look (AR-003) |
| iPhone: the scanner opened while the list or the guide looks, then closed without a code; no camera; closed over an answer; another app and back while it is open | Fixed | the look starts again when the scanner closes, so no spinner stays; nothing closes the scanner under the user's hand (AR-005) |
| UC-004, offer, no offer, Tailscale on again | Pass | |
| UC-005, change the port in the panel | Pass | new code at once |
| UC-006, closed without scanning; app never connected | Fixed | D-4 |
| UC-007, expiry, replacement, equal names, a file of 0.1.0 | Fixed | equal names in an old file (Persisted Data) |
| UC-009, a wg-easy address, a company address | Fixed | D-10 |
| New app with extension 1.0.0; new extension with an old app | Fixed | D-6, D-7 |
| Remove a phone while its panel is open | Pass | not in the list → "The code expired."; its access ends as today |
| Every removal has its replacement; every spine step its dependency | Pass | |

## Guidance For Implementation
- Start from `probes/phone-codes/program.patch` (`git apply` on `316b242`). It is a trial: take its rules and its test, not its code style. The field `code` in `PageDevice` is not part of the contract.
- Look at how the design reference built the page: `git diff fd9a40a1 cc9e01d7` in the design repository. Its world and timings are simulation.
- No key in a log, a test name, a snapshot or a screenshot. The server part's log lines stay outcomes only; one test proves it for `addPhone` as `log_test.go` does for the program.
- Never test with the user's router, phone, VPN or running node. Addresses in tests and examples: `203.0.113.0/24`, `198.51.100.0/24`.
- The extension's repository: work in an own worktree of `origin/main`; the local `main` is behind.
