# Design Spec: Desktop Control (autobyteus-60)

## Solution And Approval Basis
- Current solution revision ID: SR-006 (answers DR-001). Changed parts: "The contract version" and every place that names it; `status(ctx)` in Chinese
- Approved requirements: `requirements-doc.md`, by the user on 2026-12-24 (quoted there); SR-005 and SR-006 change no approved behavior (DEC-010 to DEC-012)
- Behavior-defining supplement: `card/desktop-control-card.html` and `.png`
- User approval of the design: Not required (he delegated design choices)
- Design status: Ready
- Investigation notes: `investigation-notes.md` (E-01 to E-30)
- Authorities read (2026-12-24): `references/design-principles.md`; `DESIGN.md` of autobyteus-workspace and of autobyteus-extensions
- Conflicts with project principles: None. The extension contract grows only by optional fields (DESIGN.md, "the second
  exception"): the new `stop` argument and the extra program files are optional; the new role needs a contract version of its own, 7.

## Current-State Read
- An extension has one server part (`server/index.mjs`) in the node's process and one page; it cannot give agents tools.
- Core already owns opt-in tools that an extension's role carries out: the computer tools call `ComputerManager`, which
  reaches the Computer Engine through `ExtensionManager.enabledProvider` and `callAction` (`src/computers/computer-engine-role.ts`).
- `stop(ctx)` is the only call at Off, Update, Remove and node stop, so an extension cannot tell Remove.
- `extension-manager.ts` has 537 lines, over the 500-line limit, so this change must not make it longer.
- The operator's skill uses X11 tools, which cannot reach Wayland windows.

## Task Size And Architectural Risk
- Task size: Large. Three repositories, a new extension with its own session program, a new role and tool family.
- Architectural risk: High. A new trust boundary (agents see and operate the user's real desktop), a frozen contract that
  grows, behavior that depends on GNOME.
- Escalation trigger: any need to reach the desktop other than through the portal, to show a prompt without the user
  pressing Allow beyond the one case DEC-008 accepts, or to store pictures or typed text elsewhere: back to the Solution Designer.

## Architecture Investigation Evidence
| Source | Observation | Decision supported | Uncertainty |
| --- | --- | --- | --- |
| E-04, E-08 | Remembered permission restores without a prompt; deleting it from the permission store ends it | Token stored by the extension; Forget deletes the store entry | None |
| E-25 to E-28 (SR-005) | The desktop keeps the permission per app id, by default taken from how the program was started; a program can name itself if an app file of that name exists | One fixed app id, registered first in every session | Real systemd scopes, a real update |
| E-05 | First event of a session is lost; unknown key symbols vanish; paste is exact | Warm-up at start; text always by paste | None |
| E-06 | The remembered permission reopens after a top-bar stop | `stopped` is stored | None |
| E-12 (P1 to P6) | The message contract below carried the whole flow | Data contract | Node as parent |
| E-18 | Interaction, clipboard and "remember" can each be off; without the last there is no token | `incomplete` with `turnOn` | None |
| E-19 | `Lookup` tells without a prompt whether the permission exists | A tool's start checks it first | None |
| E-20 | A restore took at most 0.10 s with four busy loops per core | A tool's start waits 1 s | None |
| E-21 | With the shared screen gone, the portal opens no window, returns no stream and empties the stored permission for good | `screenGone`: delete it, ask again | Real unplugging |
| E-22, E-23 | A logout closes the session; a killed program's session ends at once; a stop during a failing command is still seen | Failure rules | Real logout |
| E-24 | Team members have no run-catalog row | Name from the live run's agent definition | None |
| E-13 | Positions are in the frame's real pixels; the portal bounds them by the scaled size | The session program alone maps positions | Several screens |
| E-14 | A dead parent must not keep a session open | Ending never depends on reporting | None |
| `server-part-host.ts:36-44`, `extension-manager.ts` `unload` | One `stop` for all causes | `stop(ctx, { removing })` | None |
| `computer-composition.ts` | `isApplicationRun` | Same fact, same source | None |
| `run-events-composition.ts:114-119` | A live run's agent name through `config.agentDefinitionId` | Same source for the name | None |

## Intended Change
Add the extension `desktop-control`, which fills a new node role of the same name, and six opt-in agent tools in core that
call it. Teach the Computer Use Operator to use them.

## Change Scope
- In scope: UC-001 to UC-007. Areas: core extensions (role, version 7, `stop` argument), core desktop control and its tools,
  work-journal lines, the web role type; the extension and packer in autobyteus-extensions; the operator in autobyteus-agents.
- Derived consumers: the role union in `autobyteus-web/types/extensions.ts` (add the value; the generic card and its
  container text already fit). Packages of other extensions are unchanged.
- Deliberately left alone: the browser and computer tools; the operator's X11 scripts (still right on X11 and macOS);
  splitting `extension-manager.ts` (FU-001); the generic extension card.
- Follow-ups: FU-001 to FU-004 in `follow-ups.md`.

## Terminology
- **Desktop Control**: the extension. **Desktop session**: one open portal session, held by one session program.
- **Permission**: what the user granted in the desktop's prompt, remembered by GNOME and named by the restore token.
- **Session program**: `server/desktop_session.py`; one process, one job, one session at most.
- **Holder**: the agent run that is using the desktop.

## Use Cases And Production Paths
| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | New | Extension Manager install (exists) | Install, `start(ctx)` checks the desktop, the card shows ready, missing or unsupported | DS-005 |
| UC-002 | New | None | Card → `allow` → session program → GNOME's prompt → permission stored, or a notice for each other answer | DS-002 |
| UC-003 | New | None | Tool → DesktopControl → role action → Control → session program → portal | DS-001 |
| UC-004 | New | None | Top bar closes the session → `ended: stopped` → stored; or card → `stop` | DS-003 |
| UC-005 | New | None | Lock closes the session → `ended: locked`, nothing stored | DS-003 |
| UC-006 | New | Remove (exists) | Card → `forget`, or Remove → `stop(ctx, { removing: true })` → permission store entry and record deleted | DS-004 |
| UC-007 | Changed | Skill runs X11 scripts | Skill uses the tools on Linux with Wayland, scripts elsewhere | DS-001 |

## Relevant Supplemental Task Artifacts
| Path | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `card/desktop-control-card.html`, `.png` | Card states and texts | REQ-002, 007, 008, 010, 012 | Defines the page | Approved by delegation; shown to the user |
| `evidence/gnome-lab/` | GNOME test desktop, contract prototype | All | Start point for the session program and the live tests; not product code | Evidence |
| `evidence/results/prototype-contract.md` | Results | REQ-003, 004, 008, 009 | Validates the contract | Evidence |

## Task Design Health Assessment
- Change posture: Feature
- Current design issue found: Yes, one, small: `stop` hides whether the extension is being removed.
- Structural triggers: a second role served by core tools. Checked whether `ComputerEngineRole` should become a shared
  role caller: what the two share is `enabledProvider` plus `callAction`, which the Extension Manager already owns. The
  refusal texts and answers differ. No shared class.
- Deliberate deviations: None
- Root cause classification: Missing Invariant (Remove is invisible to the extension); otherwise No Design Issue Found
- Refactor needed now: Yes, only `stop(ctx, { removing })`. Splitting `extension-manager.ts` is Deferred (FU-001): this
  change edits three of its lines and adds none.

## Data Contract
- Contract location: this section; the role's part moves into `docs/modules/extensions.md` (section "The role `desktop-control`").
- Shown to the user: summarized with the design hand-off message, 2026-12-24; no answer needed.

| Record / message | Where | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `extension.json` | Package, catalog | `provides: "desktop-control"`, `contractVersion: 7`, `offeredOn: "every-node"`, `platforms: ["linux-x64"]` | The role | Extension | Core |
| Permission record | `ctx.dir/permission.json`, 0600 | `restoreToken` | Names the remembered permission; replaced by what each start returns | Permission section | Permission section |
| | | `stopped` | The user stopped control; only Resume clears it | Same | Same |
| App file | `${XDG_DATA_HOME, else ~/.local/share}/applications/com.autobyteus.DesktopControl.desktop`, 0644 | `Type=Application`, `Name=AutoByteus Desktop Control`, `NoDisplay=true`; no `Exec` | Lets the desktop know the session program under this name. The extension's only file outside `ctx.dir` | App identity section | The desktop's portal |
| Picture | `ctx.dir/pictures/<uuid>.png`, 0600 | PNG, longest side at most 1568 | What one look showed; deleted after 24 h | Session program | The agent, by path |
| Role action `view` | Core → extension | `run: { id, agentName }` | Who asks; `agentName` is null only when its definition cannot be read | Core | Control |
| Role action `act` | Core → extension | `run`, `action` (below) | One action | Core | Control |
| Role answer | Extension → core | `outcome: "done"`, for `view` also `picture: { path, width, height }` | Done | Control | Core, strictly |
| | | `outcome: "refused"`, `reason`, `message` | Not done, and what the user can do | Control | Core, strictly; it passes `reason` on and never interprets it |
| Page action `status` | Extension → page | `state`, `notice`, `inUse`, `agentName`, `missing`, `command`, `words` | What the card shows | Control | Page |
| Part `status(ctx)` | Extension → node | `ready`, `message`, `messageTranslations: { "zh-CN" }` | The generic card's pill and line | Control | Core |

**The contract version** is 7 (DEC-012). Version 5 is autobyteus-834's (role `shared-file-system`, beta.4) and version 6 is
autobyteus-945's (`ownerRun`, beta.7), which reached `origin/personal` before us. Version 7 is version 6 plus this role,
`stop(ctx, { removing })` and more program files in `server/`; `SUPPORTED_CONTRACT_VERSIONS` ends at 7 and
`ROLE_CONTRACT_VERSION` gets `"desktop-control": 7`.
- A version belongs to the ticket that reaches `origin/personal` first. If 7 is taken before our merge, we take the next: the same
  places change, nothing else, and it needs no new design round.
- So the number is checked twice against a fresh `origin/personal`: when implementation merges it, and by delivery right before
  the merge into it. Once released, a number never changes its meaning.

Actions (`x`, `y` in pixels of the picture `view` returned):
```
{ type: "click",  x, y, button: "left"|"right"|"middle", count: 1|2|3 }
{ type: "drag",   x, y, toX, toY }
{ type: "scroll", x, y, direction: "up"|"down"|"left"|"right", steps: 1..20 }
{ type: "type",   text: 1..10000 characters, terminal: boolean }      // terminal: paste with Ctrl+Shift+V
{ type: "keys",   keys: "ctrl+l" }                                    // names joined by "+"
```
Refusal reasons, owned by the extension: `not_ready` (missing package or unsupported desktop), `not_allowed`, `stopped`,
`locked`, `in_use`, `outside_picture`, `unknown_key`, `not_pasted` (no window took the text).

Page `state`: `needs` | `notSupported` | `notAllowed` | `asking` | `allowed` | `stopped`.
- `inUse` (boolean): a run holds the desktop. `agentName`: its name, or null; the card then says "An agent". Stop is shown
  whenever `inUse` is true, whatever the name.
- `notice` (only with `notAllowed`, in memory only, null after a restart): `{ kind }`, kind `cancelled` | `noAnswer` |
  `incomplete` | `locked` | `permissionGone` | `screenGone` | `failed`; `incomplete` also has
  `turnOn: ("interaction" | "clipboard" | "remember")[]`. Each kind's text is in the supplement.
- `words`: the prompt's own labels in the system's language without their underscore, `{ interaction, clipboard, remember, share, cancel }`.
- `missing`: package names with apt, else plain names; `command`: the one command line, or null.

**Session program messages** (JSON lines; first line is the job):
```
{ "do": "check" }                       -> { supported, missing: [package], words } and exits
{ "do": "forget", "restoreToken" }      -> { done: true } and exits
{ "do": "session", "appId", "restoreToken"|null, "promptSeconds" }
  -> { "event": "started", "restoreToken" }
  -> { "event": "ended", "reason": <below>, "message"?, "turnOn"?, "restoreToken"? }
     before started: "permissionGone" | "cancelled" | "noAnswer" | "incomplete" | "screenGone" | "locked" | "failed"
     after started:  "locked" | "stopped" | "failed" | "ended"
{ "id", "do": "view", "path" }          -> { id, ok, width, height }
{ "id", "do": "act", "action" }         -> { id, ok } or { id, refused: "outside_picture"|"not_pasted", message }
{ "do": "end" }                         -> ended
```
The keys action carries key symbols: the Control section turns names into them and refuses unknown ones before sending.
The token goes over stdin, never as an argument. `incomplete` returns the token, if there is one, so that the useless
permission is deleted. A command that fails has no answer of its own: the program ends with `failed` and a message.

**The app id** is `com.autobyteus.DesktopControl` in every session, however the node was started: managed install, plain AppImage
or a node without the app.
1. Before each session, for `allow` and for a tool, App identity makes sure that the app file is there with exactly its content;
   if not, it writes it whole and renames it into place. So a file the user or another node deleted comes back.
2. The session program calls `Register(appId, {})` as the first portal call of its connection.
3. If the file cannot be written or `Register` fails, there is no session: the end is `failed` with "the desktop did not accept the
   name of this program". The program never goes on under another id, so the permission stays (E-27).
`check` and `forget` need no id. The file stays while the extension is Off and is deleted on Remove.

**Before a tool's session starts** the program asks the permission store (`Lookup`), which opens no window. No entry:
`permissionGone`. `Start` then waits `promptSeconds`: 120 for `allow`, 1 for a tool.

**How each end is handled** (one rule: only `stopped` is the user's stop; every other end leaves the next call free to try):
| End | During | Permission | Card | The agent's call gets |
| --- | --- | --- | --- | --- |
| `started`, then we end it | `allow` | Token stored, `stopped: false` | `allowed` | - |
| `cancelled`, `noAnswer`, `incomplete`, `screenGone` | `allow` | Entry and record deleted | `notAllowed` with the notice | - |
| `locked`, `failed` | `allow` | Nothing stored | `notAllowed` with the notice | - |
| `permissionGone`, `noAnswer`, `cancelled`, `incomplete` | A tool's start | Entry and record deleted | `notAllowed`, notice `permissionGone` | `not_allowed` |
| `screenGone` | A tool's start | Same | `notAllowed`, notice `screenGone` | `not_allowed` |
| `locked` | Start or session | Kept | `allowed` | `locked` |
| `stopped` | Session | `stopped: true`, before the answer | `stopped` | `stopped` |
| `failed`; or the program exits without `ended`; or it does not answer in 15 s and is killed | Start or session | Kept | `allowed` | Thrown error with the message, `DESKTOP_CONTROL_FAILED` |
| Card's Stop | Session | `stopped: true` first, then the program is killed | `stopped` | `stopped` |
| `stop(ctx)` | Start or session | Kept, or deleted with `removing` | Off or gone | Thrown error "Desktop Control was turned off, updated or removed." |
| 2 minutes without use | Between calls | Kept | `allowed` | - |

A stop wins over a failure: before it reports `failed`, the program handles a close that is already waiting (0.3 s). When the
desktop itself ends (`org.gnome.Shell` left the bus: logout, shutdown) the reason is `failed`, not `stopped`.

- Identities: one permission per node; one session program per session; one holder run at a time; one app id for all of them.
- Invariants: `stopped` exists only with a permission. No session exists while `stopped`. A prompt appears only for `allow`;
  DEC-008's safety net is the one exception, at most 1 s, and no known case reaches it. No session exists without a registered app id.
- Permission lifecycle: created by a successful `allow`; its token replaced at each start; deleted by Forget, Remove and the
  ends in the table above.
- Picture lifecycle: created by `view`; deleted after 24 h by an hourly check while the extension is on; all deleted at
  `start` and at `stop(ctx)`, so none stays while it is Off and none outlives a crash once it is on again.

Examples:
```json
{ "restoreToken": "2f77ab47-e683-4af4-85e1-4353a3075993", "stopped": false }
{ "run": { "id": "r1", "agentName": "Computer Use Operator" }, "action": { "type": "click", "x": 512, "y": 120, "button": "left", "count": 1 } }
{ "outcome": "refused", "reason": "stopped", "message": "The user stopped Desktop Control. Ask them to press Resume in Settings → Extensions → Desktop Control. Do not try again before that." }
{ "state": "notAllowed", "notice": { "kind": "incomplete", "turnOn": ["clipboard"] }, "inUse": false, "agentName": null, "missing": [], "command": null,
  "words": { "interaction": "Fernzugriff zulassen", "clipboard": "Zugriff auf die Zwischenablage erlauben", "remember": "Diese Auswahl merken", "share": "Freigeben", "cancel": "Abbrechen" } }
{ "state": "allowed", "notice": null, "inUse": true, "agentName": null, "missing": [], "command": null, "words": { } }
{ "do": "session", "appId": "com.autobyteus.DesktopControl", "restoreToken": "2f77ab47-e683-4af4-85e1-4353a3075993", "promptSeconds": 1 }
{ "event": "ended", "reason": "failed", "message": "no picture arrived" }
```

**Readiness rule** (Control, at `start` and on "Check again"; opens no window):
1. `notSupported` when any of these fails, read from the node's environment without Python: `XDG_SESSION_TYPE` is `wayland`;
   `XDG_CURRENT_DESKTOP`, split at `:`, contains `GNOME`; `DBUS_SESSION_BUS_ADDRESS` is set. So a server without a desktop,
   another desktop and Linux inside Windows get this.
2. `needs` when a part is missing:
| Part | How it is found | apt package | Named elsewhere |
| --- | --- | --- | --- |
| Python | Starting `/usr/bin/python3` fails with "not found" | `python3`, and the four below | Python 3 |
| Python bindings | `import gi`, guarded, inside `check` | `python3-gi`, and the three below, which cannot be looked up without it | PyGObject |
| GStreamer binding | `gi.require_version('Gst', '1.0')` | `gir1.2-gstreamer-1.0` | GStreamer's introspection data |
| GStreamer plugins | Elements `pipewiresrc`; `videoconvert` | `gstreamer1.0-pipewire`; `gstreamer1.0-plugins-base` | GStreamer's PipeWire plugin; its base plugins |
| Picture library | `gi.require_version('GdkPixbuf', '2.0')` | `gir1.2-gdkpixbuf-2.0` | GdkPixbuf's introspection data |
| Desktop portal | No RemoteDesktop interface | `xdg-desktop-portal-gnome` | GNOME's desktop portal |
3. `notSupported` when RemoteDesktop is below version 2, or the Clipboard interface or `org.freedesktop.host.portal.Registry` is
   absent: the desktop is too old (DEC-011).
`command` is `sudo apt install <missing>` when `/etc/os-release` names Debian or Ubuntu in `ID` or `ID_LIKE` (the Computer
Engine's rule), else null: no other distribution was tested (DEC-005), so the card names the parts instead.

**`status(ctx)`** answers from memory:
| State | `ready` | `message` |
| --- | --- | --- |
| `needs` / `notSupported` | false | "A system package is missing." / "Not available on this desktop." |
| `notAllowed` / `asking` | false | "Not allowed yet." / "Waiting for your answer." |
| `allowed`, in use or not | true | "Allowed. An agent is using the screen." / "Allowed." |
| `stopped` | true | "Stopped by you." |
| Loaded but not started (Off) | false | "" |

`messageTranslations` (contract version 5) gives each line in Chinese too (SR-006): 缺少系统组件。/ 此桌面不支持。/ 尚未允许。/ 正在等待你的答复。/
已允许。有智能体正在使用屏幕。/ 已允许。/ 已被你停止。 in the table's order, and "" for Off. They follow the page's words.

### Data Contract Validation
| UC | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| 001 | Check, missing package, other desktop | `check` answer | None | Yes |
| 002 | Allow; cancel; no answer; each of the three switches off; lock; failure | `ended` or `started` | Permission record | No at first: only interaction was handled (AR-002). `incomplete` with `turnOn` |
| 002, 003 | Permission no longer there; screen no longer there | Permission store; no stream | Record deleted | No at first: a tool opened the prompt (AR-006). `permissionGone`, `screenGone` |
| 003, 004 | A team member uses the desktop; the user looks at the card | `inUse`, `agentName` | None | No at first: the name stood for both (AR-001). `inUse` |
| 003 | A command fails; the program dies; Off during a call | `ended: failed`, exit | None | No at first: no message (AR-004). Added with the table |
| 003 | Picture after 24 h, also when Off | File age | Files deleted | No at first: Off had no owner for it (AR-005). `stop` deletes all |
| 003 | First use after a restart; look; act | Record, frame size | Token, picture | No at first: the announced size mapped clicks wrongly at 1.25. The size no longer crosses the contract |
| 002, 003 | Restart, log out, update, or another way to start the node, then use | App file, app id | App file | No at first: the id came from the start (CR-004). Fixed id |
| 003 | The app file is missing, cannot be written, or is not accepted | App file | App file | Written again; else `failed`, permission kept |
| 003 | In use by another run; outside; unknown key; no text field | Holder, frame size, key table | None | Yes |
| 004 | Top bar, card Stop, Resume, restart | `ended: stopped` | `stopped` | Yes |
| 005 | Lock, use while locked, unlock | `ended: locked` | None | Yes |
| 006 | Forget; Remove; the store does not answer | Token | Record deleted; on Remove the app file too | No at first: Remove was invisible. Added `removing` |

- Checks run: `evidence/results/prototype-contract.md`, in the GNOME test desktop. The prototype sent real positions and
  sizes; in the target the session program does the mapping itself, with the prototype's proven formula.

## Persisted Data / State Transition Decision
Not Affected: new data only, in the extension's own new folder and its app file. Nothing is released, so a permission
stored under another app id exists only on test machines: allow once more there. A missing or unreadable `permission.json` means
"not allowed"; the user presses Allow again.

## Data-Flow Spine Inventory
| ID | Scope | UC | Attached at | Start | End | Governing owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | 003, 007 | - | Agent's tool call | Result with picture path, done or refusal | `DesktopControl`, then `Control` | An agent sees and acts |
| DS-002 | Primary End-to-End | 002 | - | Allow on the card | Permission stored | `Control` | Consent |
| DS-003 | Return-Event | 004, 005 | DS-001 at `Control` | Session closed by the desktop | State, and the call in flight refused | `Control` | Stop and lock |
| DS-004 | Primary End-to-End | 006 | - | Forget, or Remove | Permission gone | `Control` | Withdrawal |
| DS-005 | Primary End-to-End | 001 | - | Install or node start | Card state | `Control` | Readiness |
| DS-006 | Bounded Local | 003 | DS-001 at `Control` | Last use | Session ended after 2 minutes | `Control` | The indicator must mean "in use" |

**Area:** the files listed in Target Subsystem / Folder / File Mapping.

## Primary Execution Spines
- DS-001: `tool manifest → DesktopControl → ExtensionManager.callAction → Control → DesktopProgram → session program → portal`
- DS-002: `card page → page bridge → ExtensionManager.callAction → Control → DesktopProgram → session program → GNOME prompt → Control → Permission`
- DS-004: `card page → … → Control → Permission + DesktopProgram (forget)`; `ExtensionManager.remove → LoadedServerPart.stop(removing) → Control → same`
- DS-005: `ExtensionManager → part.start → Control → DesktopProgram (check)`

## Return Or Event Spines
- DS-003, at `Control`: `desktop closes session → session program (desktop gone? locked?) → ended → DesktopProgram → Control → Permission (stopped) → call in flight refused → card polls status`

## Bounded Local Spines
- DS-006, at `Control`: `call answered → (re)set 2-minute timer → end session → holder cleared`.
- Calls run one after another in `Control`'s queue. `stop` does not queue: it ends the session program at once and the call in flight is refused as `stopped`.

## Spine Narratives
| ID | Narrative | Nodes | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The tool checks the arguments' shape and names its run. `DesktopControl` refuses an application's run, finds the provider and calls `view` or `act`. `Control` refuses by its state (not ready, asking, not allowed, stopped, in use), opens a session if none is open, and sends one command. The session program maps picture pixels to the screen, acts, waits 0.3 s for the screen to react, and answers. Core turns the answer into the tool's result | DesktopControl, Control, session program | DesktopControl for who may ask; Control for whether and when | Work-journal line, picture cleaning |
| DS-002 | `allow` answers at once with `asking`; the page polls. The session program opens the prompt for up to 120 s. With all three switches on, the token is stored and the session ended at once; any other answer becomes a notice | Control, Permission, session program | Control | Prompt labels |
| DS-003 | A close the desktop reports without our asking means the user stopped it, unless the screen is locked or the desktop itself is gone. A program that dies reports nothing: a failure, never a stop | Session program, Control | Control | None |
| DS-004 | End the session, delete the entry from the desktop's permission store, delete the record, and on Remove the app file. If the store does not answer in 2.5 s both files are still deleted and the log says so | Control, Permission, App identity | Control | None |
| DS-005 | `check` runs at start and on "Check again"; it opens no prompt | Control | Control | None |

## Spine Actors / Main-Line Nodes
Tool manifest, DesktopControl, ExtensionManager, Control, DesktopProgram, session program.

## Ownership Map
```text
DesktopControl (autobyteus-server-ts/src/desktop-control/desktop-control.ts; planned)
- Decides: that an application's run is refused; which provider is called; the text when none is on
- Holds or writes: nothing
- Creates / Starts / Publishes to: none
- Used by: DS-001, the six tools
- Does not own: permission, state, one-at-a-time, positions (Control); argument shapes (tool contract)

Desktop tool contract (src/agent-tools/desktop-control/; planned)
- Decides: tool names, descriptions, argument shapes and limits
- Used by: DS-001; native tools and the MCP adapter
- Does not own: whether an action may run

ExtensionManager (src/extensions/services/extension-manager.ts; existing, modified)
- Now: one stop for every cause; a part not loaded since the start gets none
- After: Remove loads the part and stops it with removing: true
- Does not own: anything about the desktop

Control (autobyteus-extensions/desktop-control/server/index.mjs, section; planned)
- Decides: the state, who holds the desktop, when a session starts and ends, every refusal and its message, key names
- Holds: state, holder, idle timer, queue, last check
- Starts: DesktopProgram jobs
- Used by: DS-001 to DS-006
- Does not own: the stored record (Permission); pixels and portal calls (session program)

Permission (same file, section; planned)
- Holds or writes: permission.json, the only writer
- Does not own: when to stop or forget (Control)

App identity (same file, section; new in SR-005)
- Decides: the app id and the app file's place and content
- Holds or writes: the app file, the only writer: before each session, and its deletion on Remove
- Does not own: registering (session program); when a session starts (Control)

Pictures (same file, section; planned)
- Decides: a picture's path and when it is deleted (older than 24 h: hourly; all: at start and at stop)
- Starts: the hourly timer; `stop` clears it

DesktopProgram (same file, section; planned)
- Starts: the session program; one session at a time; kills it when it does not answer or end in time
- Decides: time limits. 15 s for a command, then it kills the program. In `stop(ctx)`: kill at once, then at most 2.5 s for
  `forget`, so it fits the node's 5 s
- Does not own: what an end means (Control)

Session program (desktop-control/server/desktop_session.py; planned)
- Decides: registering the given app id before anything else, position mapping, warm-up, paste and clipboard restore, picture size, whether an end was a lock, a stop or a failure
- Holds: one portal session, the user's clipboard text while pasting
- Does not own: the token's storage, retries, who may ask

Card page (desktop-control/ui/index.html; planned)
- Decides: texts in English and Chinese for each state
- Holds: nothing; polls status every 2 s
```

## Thin Entry Facades / Public Wrappers
| Facade | Owner behind | Why | Must not own |
| --- | --- | --- | --- |
| Native tools, MCP adapter provider | Tool manifest, DesktopControl | Two entry forms of one tool, as for the computer tools | Rules or texts |
| The part's `actions` object | Control | The extension contract | Decisions |

## Off-Spine Concerns
| Concern | Spine | Serves | Responsibility | Why | Risk on the main line |
| --- | --- | --- | --- | --- | --- |
| Process binding | DS-001 | Tools | Hands the composed DesktopControl to statically registered tools | Tools are registered before the studio is composed | Hidden global if used elsewhere |
| Work-journal lines | DS-001 | Work journal | One line per call; typed text only as a character count | A readable journal | Private text copied into memory |
| Pictures | DS-001 | Control | Paths and cleaning | Privacy | Forgotten files |

## Existing Capability / Subsystem Reuse Check
| Need | Searched | Found | Decision | Why |
| --- | --- | --- | --- | --- |
| Call an extension by role | `enabledProvider`, `callAction` | `extension-manager.ts:202,230` | Reuse | |
| Is it an application's run | `isApplicationRun`, `getLookupByRunId` | `computer-composition.ts`; the studio's one `applicationRunLookup` | Reuse the lookup | |
| Agent name of a live run | `getCatalogRow`; `describeRun` | `AgentRunHistoryCatalogService` (no row for a team member); `run-events-composition.ts:114` (every live run) | Reuse the second source: `AgentRunManager.getActiveRun(runId)?.config.agentDefinitionId`, then `getAgentDefinitionById` | |
| Why a role is not on | `ComputerEngineRole.unavailable` | Computer texts for nine cases | Create one text | An agent can only tell the user to open Settings → Extensions, where the card already gives the reason |
| Screen of a node | `node-desktop`, `desktop-streams` | The virtual desktop inside a Docker node | Not reused | Another desktop, another protocol (RFB) |
| A fixed app id | The managed install's file `autobyteus/managed.desktop` | Exists only for a managed install, and its id belongs to the app | Not reused; the extension has its own file | A plain AppImage or a node without the app has no such file |
| Settings page style | `private-network-own-vpn/ui/index.html` | Styles, translation, polling, resize | Follow the pattern; the page stays self-contained | Packages share no files |

## Main Domain Subject Naming Check
| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Extension, role, core folder | Desktop Control, `desktop-control` | Yes | Yes | "Node desktop" is a Docker node's own desktop | GLOSSARY entries say the difference |
| Tools | `view_desktop`, `click_on_desktop`, `drag_on_desktop`, `scroll_on_desktop`, `type_on_desktop`, `press_keys_on_desktop` | Yes | Yes | The browser's `screenshot` | Descriptions say "the user's own screen" |

## Ownership Overlap Check
| Pass | Item | Owners | Verdict | Reason | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | Argument limits | Tool contract; Control | One owner each | The tool contract owns shapes. The picture's edge and key names are known only in the extension | Control and the session program check only those |
| 1 | Position mapping | Control; session program | One owner | The frame size is known only with the frame | Session program; the size left the contract |
| 1 | "In use" | Control's holder; `agentName` | One owner | A missing name must not hide a user of the screen | `inUse` from the holder |
| 1 | "Stopped" | Permission; Control | One owner per fact | Permission stores, Control decides | None |
| 1 | Texts for missing states | Control (agent messages); page (card texts) | Separate owners | Different readers and languages; rewording the card touches only the page | The page gets states, never texts |
| 1 | Who may use it | Agent definition; DesktopControl; Control | Separate owners | Opt-in list; application rule; one at a time | None |
| 2 | Not-ready reason | Core text; Control | Separate owners | Core speaks only when no provider is on; then the extension cannot | None |
| 2 | Lock against stop | Session program; Control | One owner | Only the program can ask at the moment of closing | Control stores by reason |
| 3 | Permission still valid | Permission record; the desktop's store | Separate owners | The store is the desktop's and can change without us; the record is only our key to it | Asked before each tool's start |
| 1 | App id | App identity; session program | One owner | The program gets it in its job and knows none itself | `appId` in the job |
| 3 | End of a picture | Pictures; `stop` in Control | One owner | Control calls Pictures' `deleteAll` | None |
A fourth pass, over the SR-003 changes, and a fifth, over the SR-005 changes, found nothing new.

## Ownership Boundaries
Core never reads the desktop, the token or the extension's files; the extension never learns about agent definitions or
applications. `Control` is the only way to a session: page and role actions both go through it.

## Boundary Encapsulation Map
| Boundary | Encapsulates | Callers | Forbidden bypass | If too thin |
| --- | --- | --- | --- | --- |
| `DesktopControl` | Provider lookup, answer reading | The tools | A tool calling `callAction` | Add a method |
| `Control` | Permission, App identity, Pictures, DesktopProgram | The part's `actions`, `start`, `stop` | An action touching the record or the program | Add a method |
| Session program messages | Portal, PipeWire, key and pointer calls | DesktopProgram | D-Bus from `index.mjs`; `org.gnome.Mutter.*` anywhere | Add a message |

## Dependency Rules
| From | To | Used by | Allowed / Forbidden |
| --- | --- | --- | --- |
| `src/agent-tools/desktop-control/*` | `src/desktop-control/{desktop-control-process-binding,desktop-control-contract}` | DS-001 | Allowed |
| `src/agent-tools/mcp/providers/desktop-control-tools-mcp-adapter-provider` | `src/agent-tools/desktop-control/desktop-control-tool-manifest` | DS-001 | Allowed |
| `src/desktop-control/desktop-control` | `src/extensions/services/extension-manager` (type), `src/extensions/domain/extension-error`, `src/extensions/domain/extension-description` (type `ExtensionRole`) | DS-001 | Allowed |
| `src/compositions/desktop-control-composition` | `src/desktop-control/*`, `AgentRunManager`, the agent definition service, run lookup, ExtensionManager | Composition | Allowed |
| `src/extensions/**` | `src/desktop-control/**`, `src/agent-tools/**` | | Forbidden (back edge) |
| `src/desktop-control/**` | `src/agent-tools/**`, `src/computers/**` | | Forbidden |
| `desktop-control/server/index.mjs` | Node built-ins; starts `desktop_session.py` beside it | DS-001 | Allowed |

| Contract | Owner | Imported by | Spine |
| --- | --- | --- | --- |
| Role `desktop-control` | `docs/modules/extensions.md`; core's types in `desktop-control-contract.ts` | Core by import; the extension by contract version | DS-001 |
| `stop(ctx, { removing })` | `server-part-host.ts` | Extensions by contract | DS-004 |
| Session program messages | `desktop_session.py`, header comment | `index.mjs` by shape | DS-001 to DS-005 |

Collaborators arrive by constructor from `composeDesktopControl` (`extensions`, `isApplicationRun`, `agentNameOf`, for any live run). One
process-wide binding, as for computers: tools are registered statically before the studio exists; the binding is set
before the server serves, a call without it fails loudly, and release clears it.

## Interface Boundary Mapping
| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `DesktopControl.view(runId)`, `.act(runId, action)` | The user's desktop | Ask the provider for this run | Run id | Adds the application rule, the agent's name and strict reading |
| `actions.view`, `actions.act` | Same | Role | `run.id` | Core only by convention; the page never calls them |
| `actions.status/allow/stop/resume/forget/check` | Card | Page | None (one desktop) | All answer the new status |
| `LoadedServerPart.stop(timeoutMs?, removing = false)` | Server part | Passes `{ removing }` as `stop`'s second argument | None | Older parts ignore it |

Errors to the agent use the tools' existing shape `{ error: { code, message } }`: `DESKTOP_CONTROL_REFUSED` (with `reason`),
`DESKTOP_CONTROL_UNAVAILABLE`, `DESKTOP_CONTROL_NOT_FOR_APPLICATIONS`, `DESKTOP_CONTROL_ARGUMENT_INVALID`,
`DESKTOP_CONTROL_FAILED`.

## Interface Boundary Check
| Interface | Singular? | Identity explicit? | Selector risk | Action |
| --- | --- | --- | --- | --- |
| `act` with typed actions | Yes: one action on one desktop | Yes | Low | Strict union; each tool sends exactly one type |
| Others above | Yes | Yes | Low | None |

## Subsystem / Capability-Area Allocation
| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `src/extensions` | Role, version, `stop` argument | DS-004, 005 | Extend |
| `src/desktop-control` | Who may ask, provider call | DS-001 | Create New |
| `src/agent-tools/desktop-control`, MCP provider, work journal | Tools | DS-001 | Create New beside `computers` |
| autobyteus-extensions `desktop-control/` | Everything on the desktop | All | Create New |
| autobyteus-agents operator | When to use the tools | UC-007 | Extend |

## Draft File Responsibility Mapping
Same as the final mapping below; no file was merged or split after the draft.

## Reusable Owned Structures Check
| Structure | File | Owner | Why shared | Redundant fields removed | Overlaps removed | Must not become |
| --- | --- | --- | --- | --- | --- | --- |
| Action union, answer reader, limits, refusal class | `src/desktop-control/desktop-control-contract.ts` | desktop control | Tools build actions, DesktopControl reads answers | Yes | Yes | A place for tool texts |

## Shared Structure Tightness Check
| Structure | One meaning per field | Redundant removed | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| Action | Yes; `x`, `y` always picture pixels | Yes | Low | None |
| Page status | Yes; `inUse` and `agentName` are separate; `notice` only with `notAllowed` | Yes | Low | None |

## Final File Responsibility Mapping
See the next table: it gives each file's owner and single concern.

## Applied Patterns
State machine in `Control`; child process with JSON lines and end-on-closed-stdin, as Voice Input's worker (repository rule).

## Target Subsystem / Folder / File Mapping
**autobyteus-workspace** (`S` = `autobyteus-server-ts`)
| Path | Change | Owner | Responsibility | Must not contain |
| --- | --- | --- | --- | --- |
| `S/src/extensions/domain/extension-description.ts` | Modify | Extensions | Version 7, role `desktop-control` from version 7, beside the base's `shared-file-system` and `ownerRun` | |
| `S/src/extensions/domain/extension-availability.ts` | Modify | Extensions | The role needs this computer (`container` reason) | |
| `S/src/extensions/server-parts/server-part-host.ts` | Modify | Server Part Host | `stop(timeoutMs?, removing)` → `module.stop(ctx, { removing })` | |
| `S/src/extensions/services/extension-manager.ts` | Modify, same length | ExtensionManager | `remove` calls `unload(id, true)`, which loads the part first and passes `removing` | Desktop knowledge |
| `S/src/desktop-control/desktop-control.ts` | Add | DesktopControl | `view`, `act` | Tool texts |
| `S/src/desktop-control/desktop-control-contract.ts` | Add | Same | Types, limits, answer reader, refusal class | |
| `S/src/desktop-control/desktop-control-process-binding.ts` | Add | Same | Bind, get, release | |
| `S/src/compositions/desktop-control-composition.ts` | Add | Composition | Builds and binds it | Rules |
| `S/src/compositions/build-studio-server.ts` | Modify, stays under 500 lines | Composition root | Compose after the extensions with the same run lookup; release at close | |
| `S/src/agent-tools/desktop-control/desktop-control-tool-contract.ts` | Add | Tools | Names, descriptions, schemas, parsers | |
| `S/src/agent-tools/desktop-control/desktop-control-tool-manifest.ts` | Add | Tools | One manifest per tool; error shape | |
| `S/src/agent-tools/desktop-control/desktop-control-native-tools.ts` | Add | Tools | Native forms and registration | |
| `S/src/agent-tools/mcp/providers/desktop-control-tools-mcp-adapter-provider.ts` | Add | Tools | MCP form | |
| `S/src/agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.ts`, `S/src/startup/agent-tool-loader.ts` | Modify | Tools | Register | |
| `S/src/agent-work-journal/rendering/platform/desktop-control-tool-converters.ts` | Add | Work journal | Six lines | Typed text |
| `S/src/agent-work-journal/rendering/platform/platform-tool-converters.ts` | Modify | Work journal | Include them | |
| `autobyteus-web/types/extensions.ts` | Modify | Web | Role value, comment | |
| `S/docs/modules/extensions.md`, `S/docs/modules/desktop-control.md` (Add), `GLOSSARY.md`, `DESIGN.md` (extension contract paragraph, if it names versions) | Modify | Docs | Version 7, role, terms | |
| `ExtensionCard.vue`, `extensionPageBridge.ts`, `src/computers/**` | Keep | | | |

**autobyteus-extensions**
| Path | Change | Responsibility |
| --- | --- | --- |
| `desktop-control/extension.json` | Add | Description, English and `zh-CN` |
| `desktop-control/server/index.mjs` | Add | Sections Permission, App identity, Pictures, DesktopProgram, Control, contract object |
| `desktop-control/server/desktop_session.py` | Add; built as three files (`desktop_bus.py`, `desktop_clipboard.py`, `desktop_session.py`) | The session program (`/usr/bin/python3 -I`). SR-005: a session's `Bus` registers the job's `appId`; `check` asks for `Registry` |
| `desktop-control/ui/index.html` | Add | The card, as in the supplement |
| `scripts/lib/extension-package.mjs` | Modify | From version 7 pack every file in `server/`; `provides: "desktop-control"` needs version 7. Older extensions, Shared File System at 5 and AutoByteus VPN at 6 included, pack byte for byte as before |
| `tests/desktop-control.test.mjs`, `tests/pack-and-catalog.test.mjs` | Add, Modify | Server part against a scripted session program; packer rule |
| `tests/desktop-control-live/` | Add | The GNOME test desktop from `evidence/gnome-lab`, run on request |
| `DESIGN.md`, `README.md`, `TESTING.md` | Modify | Version 7's program files; the extension's specifics, its one file outside `ctx.dir` included; the live tests |
| `catalog.json` | Modify at release only | The entry |

**autobyteus-agents** (`agents/computer-use-operator/`)
| Path | Change | Responsibility |
| --- | --- | --- |
| `agent-config.json` | Modify | The six tool names |
| `skills/computer-use-operation/SKILL.md` | Modify | On Linux with Wayland use the tools in place of the X11 scripts: look, act, look; relay a refusal's message; after `stopped` do nothing until the user resumes; never answer the desktop's permission window; no passwords by typing |

## Folder Boundary Check
| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `src/desktop-control/` | Domain | Yes | Low | Three small files, one owner |
| `src/agent-tools/desktop-control/` | Transport | Yes | Low | Same split as `computers` |
| `desktop-control/server/` | Domain plus provider | Yes | Low | Two files because two languages; `index.mjs` in owner sections by repository rule |

## Derived Layering
Tool → who may ask (core) → whether and when (extension) → how (session program). Each knows only the next.

## Legacy Removal Policy
- Obsolete paths in this scope: None in product code. The X11 scripts still serve X11 and macOS.
- Compatibility wrappers kept: None.

## Removal / Decommission Plan
| Item | Why | Replaced by | Notes |
| --- | --- | --- | --- |
| The user's own `~/.local/share/desktop-automation/session.py` | Superseded for agents | The tools | His file, outside the repositories: not touched; mentioned at delivery |

## Backward-Compatibility Rejection Log
| Mechanism | Why considered | Decision | Instead |
| --- | --- | --- | --- |
| Role under a contract version already released (4; 5 since beta.4; 6 since beta.7) | Reach today's app | Rejected | It would show as on with no tools (E-29); version 7 shows "Needs a newer AutoByteus" |
| Fall back to key symbols when a paste is not taken | Terminals | Rejected | `terminal: true` pastes with Ctrl+Shift+V; otherwise `not_pasted` |
| Without `Registry`, use the id from the start | Ubuntu 24.04 | Rejected | The permission would be lost at some restarts, the failure of CR-004; "not supported" instead (DEC-011) |
| Fall back to GNOME's private interface | No prompt | Rejected | Goes round the user's consent |

## Concrete Examples
| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Position | Agent clicks (512, 120) as seen in the picture; the session program maps it with the frame size | Core or the agent multiplying by a scale | Scale errors hit the wrong button |
| Ending | Close the session even if the end cannot be reported | `print` first, then close | E-14 |
| Stop | `ended: stopped` → store, then answer | Answer, then store | A crash between would let an agent come back |
| Failure | Handle a waiting close, then `failed` | `failed` at once | The user's stop would be forgotten and the next call would reconnect |
| App id | `Register` fails → end `failed` | Carry on and hope | The desktop would refuse and we would delete a good permission |
| In use | `inUse: true, agentName: null` → "An agent is using the screen", Stop | Deriving "in use" from the name | A team member has no catalog row |

## Change / Refactor Sequence
1. Core: version 7, role, `stop` argument; DesktopControl; tools; journal; web type; docs. Released app needed before step 3 reaches users.
2. Extension with session program, card, packer, tests; developed against step 1 with a development catalog (`sign-catalog.mjs`).
3. Release order, each on the user's word: AutoByteus, then the package, then the catalog entry.
4. Operator skill and tools list merged after the AutoByteus release (an older app skips unknown tools with a warning).

## Key Tradeoffs
- A Python session program: Node has no D-Bus or PipeWire; Ubuntu's own packages have both, so nothing is downloaded.
- Pasting changes the clipboard for about a second, and a clipboard that held no text (an image) is not brought back.
  Clipboard history tools can see typed text. In exchange every character arrives on every keyboard layout.
  A stop in the middle of a paste leaves the agent's text on the clipboard: stopping at once matters more.
- The session ends after 2 minutes: a new start costs about 0.8 s.
- One small file outside the extension's folder, in exchange for a permission that does not depend on how the app was started.

## Risks
- Another ticket may take version 7 first: see "The contract version" for the rule and the two checks.
- The app id is proven with scopes we made ourselves. Real systemd scopes, log out, reboot and a real app update are for
  API-V02 and API-V05 on the virtual machine, before the user's own check.
- DEC-008, the safety net: if the desktop refuses a permission its store still holds, the first tool call opens the prompt for at
  most 1 s, with keyboard focus; the agent gets `not_allowed`, the permission is deleted, so it happens once, and the card asks for
  Allow. No known case reaches this. A timeout may delete it: a restore took at most 0.10 s under heavy load, and a wrong
  deletion costs one more Allow.
- A program that hangs and is killed cannot report a stop pressed in that moment, so the next call would reconnect. The
  prototype bounds every wait inside the program at 5 s, below the 15 s limit.
- GNOME's private format in the permission store is never read, only the entry's existence.
- A static screen may send no frame to a new reader: after 1 s without one, nudge the pointer by one pixel and read again.
- A GNOME update can change the prompt or lock behaviour: the live tests are the check.
- The real lock (AC-007 with the user), a real logout and a real unplugged screen were only simulated.
- A program that holds the node owner's credential can call the role's actions directly with an invented run, as it can for
  the Computer Engine. It is the same class as REQ-012's harmful program (E-09); agent sandboxing is autobyteus-55.

## Design Walk
| Walk | Result | What failed and changed |
| --- | --- | --- |
| UC-001 | Fixed | SR-006, install on beta.5: with version 5 it would show On with no tools (E-29) → a version of its own, now 7, "Needs a newer AutoByteus". Before: no readiness rule, no `status(ctx)` (AR-007): both written, tables above |
| UC-002 | Fixed | Clipboard and remember switches, cancel, no answer, lock during the prompt (AR-002, AR-003): `incomplete`, notices, card states 3 to 9 |
| UC-003 | Fixed | Mapping at 1.25; first event; failures (AR-004); permission or screen gone (AR-006); pictures while Off (AR-005). SR-005, the second use after the user quits and starts the app another way: the id changed and the permission was lost (CR-004) → fixed app id; also walked with the app file deleted, not writable and not accepted |
| UC-004 | Fixed | The Operator as a member of `marketing-team`: no catalog row → name from its definition; were that unreadable, `inUse` still shows "An agent" and Stop (AR-001). Stop during a prompt: the card offers none, GNOME's Cancel ends it. Logout: not stored as a stop |
| UC-005 | Pass | |
| UC-006 | Fixed | Remove: `stop(ctx, { removing: true })`; also for an extension that is Off. SR-005: Remove deletes the app file; were a second node of the same user still using it, that node writes it again at its next session |
| UC-007 | Pass | |
| Overlap, dependencies, inventory, removals | Pass | |

## Guidance For Implementation
- Start from `evidence/gnome-lab/desktop_session.py`, a prototype: keep its order and formulas, not its density. Write it
  readable, in functions by owner, and add `check`, `forget`, picture-pixel actions and the returned token of an incomplete permission. The card's
  Chinese texts follow the supplement's English.
- SR-006 starts with merging `origin/personal` and the extensions' `origin/main`. Delivery's trial merge lists the conflicts and the
  four-group rerun plan (`release-deployment-report.md`): two features at the same places, keep both. "Newer than this app" test
  cases move to 8. Prove with the released beta.7 parser that version 7 reads as not supported. Our Remove loads and stops an
  extension that is Off, so check that for AutoByteus VPN too, as was done for Shared File System.
- `Register` goes on the session's own connection, before the portal's version or anything else is asked there (E-26).
- Live tests for the app id: `evidence/app-id/` shows how the test desktop gives the program a scope name (Docker's
  `writable-cgroups=true`, `managed.desktop` present). Cases: allow in one scope and use in another; app file deleted between
  two uses; `Register` refused → the call fails and the card stays "Allowed"; Remove deletes the app file. The first one
  must fail on extensions `5d7fb8b`. Unit test: `Registry` absent → `notSupported`. Tests point `XDG_DATA_HOME` at their own
  folder, never at the user's applications folder.
- `gi` is imported inside `check` with a guard, never at the top of the file, or a missing `gi` cannot be reported.
- The lock service must be allowed to auto-start when asked (`GetActive`), else a lock looks like a stop.
- Never log or throw typed text, the token or a picture path's content: the Extension Manager logs every thrown message.
- Test only in the test desktop. Nothing may open a prompt, take a picture or send input on the user's desktop without
  him present and told; only he answers the prompt.
- Commit no picture of a real desktop. The repositories are public.
