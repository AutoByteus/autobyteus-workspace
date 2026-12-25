# Desktop Control

Agents can see and operate the desktop of the user signed in on a node's computer (autobyteus-60). Core owns the tools
and who may ask; an extension that fills the node role `desktop-control` owns everything on the desktop
([the role](./extensions.md#the-role-desktop-control)). Core imports no extension, reads no picture and no stored
permission, and interprets no refusal.

## The tools

Opt-in: an agent has them only when its definition lists them (the Computer Use Operator does). Each has a native form
and an Agent Tools MCP form with one contract (`src/agent-tools/desktop-control/`).

| Tool | Arguments | Result |
| --- | --- | --- |
| `view_desktop` | none | `{ path, width, height }`: a PNG of the screen on this computer |
| `click_on_desktop` | `x`, `y`, `button?` (`left`), `count?` (1) | `{ done: true }` |
| `drag_on_desktop` | `x`, `y`, `toX`, `toY` | `{ done: true }` |
| `scroll_on_desktop` | `x`, `y`, `direction`, `steps?` (3, at most 20) | `{ done: true }` |
| `type_on_desktop` | `text` (at most 10000 characters), `terminal?` | `{ done: true }` |
| `press_keys_on_desktop` | `keys`, as `ctrl+l` | `{ done: true }` |

Points are pixels of the last picture; the extension alone maps them to the screen, whatever its scaling. Before an
action sends anything, the extension reads the shared screen once: if it has changed or is gone, nothing is sent, the
action fails (`DESKTOP_CONTROL_FAILED`) and its message says to look again. A single character in `keys` must be one on
the user's keyboard; `type_on_desktop` types any text.

## Errors

`{ error: { code, message, reason? } }`:

| Code | When |
| --- | --- |
| `DESKTOP_CONTROL_REFUSED` | The extension refused; `reason` is its own word (`stopped`, `locked`, …) and `message` says what the user can do |
| `DESKTOP_CONTROL_UNAVAILABLE` | No extension that is on provides `desktop-control` |
| `DESKTOP_CONTROL_NOT_FOR_APPLICATIONS` | The run belongs to an application |
| `DESKTOP_CONTROL_ARGUMENT_INVALID` | An argument is missing, of the wrong type, out of range or unknown |
| `DESKTOP_CONTROL_FAILED` | The action failed, or the extension answered in a form this node does not read |

## Core's side

`DesktopControl` (`src/desktop-control/desktop-control.ts`) refuses an application's run, finds the provider with
`ExtensionManager.enabledProvider` at every call, names the asking agent from its live run's definition and reads the
answer strictly. `composeDesktopControl` builds it in the studio and binds it for the statically registered tools.

The work journal writes one line per call; typed text appears only as a character count. As for every tool, the
conversation in the run history holds the calls with their arguments.

Server tests: `tests/unit/desktop-control/`, `tests/unit/agent-tools/desktop-control/`,
`tests/integration/desktop-control/` (an application's run is refused) and `tests/e2e/desktop-control/` (the six tools on
a built node, with a stand-in extension). The desktop itself is tested with the extension, in a GNOME test desktop
(`autobyteus-extensions`, `tests/desktop-control-live/`).
