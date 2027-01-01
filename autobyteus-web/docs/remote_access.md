# Phone Access / Remote Access

Phone Access lets a phone browser, PWA, AutoByteus Android shell, or AutoByteus iOS shell connect to the desktop-owned AutoByteus node over a private network path that the user or organization already trusts. The shared client surface is the Nuxt mobile web shell served by the backend under `/mobile`; native wrappers reuse the same pairing and transport protocol rather than bundling a separate AutoByteus runtime. The iOS app also bundles a demo build of the same phone screens, which runs against a sample node inside the page and never reaches a real node (see [The demo build (iOS)](#the-demo-build-ios)).

## What Phone Access Does

- The desktop app exposes **Phone Setup** in the top-level **Nodes** screen for the node of the current window: the desktop's own node, a Docker node on this computer, or a node on another machine. Desktop/Electron access to a node uses the trusted private-network product model; paired phones use separate mobile credentials.
- Phone Setup is one panel, **Phones** (`components/settings/phone/PhonesPanel.vue`, state in `stores/phoneAccessStore.ts`). The user never types or chooses an address: see [Connecting a phone](#connecting-a-phone).
- The pairing QR opens `<address>/mobile?pairing=<payload>` on the phone. The payload (`version: 1`, unchanged) holds a five-minute single-use pairing code, one address selected by Phone Setup for this node, and the node's name as the phone shows it (`serverName`).
- After pairing, the phone stores a mobile node session locally (with the node's name, `nodeName`) and uses the same node endpoint model as the desktop web app to derive REST, GraphQL, and WebSocket URLs from the paired base URL.
- Supported mobile routes run in a phone shell; desktop-only routes redirect back to the mobile shell with an explicit unsupported-feature notice.


## Mobile Shell and Desktop Boundary

Phone Access is additive to the existing desktop/web product. The phone shell is mounted under `/mobile`. Normal desktop routes, including standard `/workspace` and browser desktop flows, continue to use the regular adaptive web/desktop shell and must not be rewritten to the mobile shell.

Stale or unsupported phone links such as `/mobile/workspace` stay inside the mobile experience and show the unsupported-feature notice above the run list. Desktop-only workflows remain available from desktop/Electron and should not be forked or degraded by mobile journey refinements.

### Screens (autobyteus-277)

- **Run list** — the phone's only main screen. It lists the same runs as the desktop Runs view (`runListStore`): every non-archived top-level Agent, Team and Org run, newest first by last activity, the newest five then **Show older (N)**. Under each run is its delegated work as a tree: task agents and task teams under an Agent run, members under a Team or Org run, a member's own delegated work under it, and runs on other nodes with their node's chip (autobyteus-278). A run with delegated work and an Org run start unfolded; a team's members start folded. A task agent or task team row shows its current Task's summary, a run on another node its title, and every other row (members, an Org's task rows) its name only. Each row's avatar slot shows its definition's picture (autobyteus-669), the same one for every copy of that definition, else the initials or the team or org icon; a run on another node shows the fallback, since this node cannot serve its definition's picture. The picture is read with the phone's credential in the `Authorization` header, never in the address, once per address ([Avatars](./agent_management.md#avatars)). A delegated row under a listed Agent run that is active and not open follows its child's current state on each poll, as on the desktop (see [Workspace layout](./workspace_layout.md), "Delegated row states"); a row on another node keeps its own state source. The top bar's node name opens the connection sheet; the **menu** at its right end (three lines, read aloud as "Menu"; `MobileMenu`, autobyteus-902) holds the node's places, **Applications** and **Accounts** (below), then the phone's own **Text size**; in the demo it holds only Text size. The round **+** opens New run. The phone reads the complete history and polls it every 5 s only while the list is on screen and the page is in front.
- **Run screen** — a tap on a row's body opens that agent's conversation with the shared composer; a Team run opens its coordinator, and an Org run opens the first member of its configuration (a Team member opens its coordinator). One 56px bar: ←, the agent's name with its state and "in <parent>", and ⋮. While an open is pending the screen shows only "Opening…". A run on a node that does not answer shows the remote notice instead of the conversation. When the open agent's own stream loses the paired node and cannot reconnect, the bar's dot turns red and its state line reads "Not reachable", and the conversation stays on screen ([Live run streams on the phone](#live-run-streams-on-the-phone), autobyteus-738).
- **⋮ views** — Artifacts, Files, Messages (every run with a messages view: a Team's or Org's member, and every standalone run but an application-owned one, autobyteus-565), Activity, Computers (for every run on the paired node, [below](#computers-and-the-node-desktop-on-the-phone)) and Settings, in this order with Settings always last (autobyteus-534), each its own screen for the open agent. Files is a read-only browser of the open agent's folder with one search over the workspace, no filters; an opened file is full screen with no Attach. Messages lists the open agent's messages with their file references; a reference opens full screen. A standalone run's Messages lists every message its agent sent or received, newest first, 50 at a time with a "Load more" row, and a message with an agent on another node carries that node's name as a chip (autobyteus-565). A remote run's Artifacts and Files say the files are on that node. A file link in a conversation opens full screen on the Files screen (a history entry; Back closes it): inside the open agent's folder as a workspace file; anywhere else on the node's computer (a Docker node: inside its container) as a **node file**, read-only, by its absolute path (`screen=files&nodeFile=`, `useMobileNodeFile`, `GET /rest/node-files/content?path=`, autobyteus-436). A missing path says "This file was not found on the computer.", a folder "This path is a folder, not a file."; a link in a run on another node says "This file is on <node>, where this run runs." (autobyteus-471). A text file shows in full whatever its size (autobyteus-471). A video or audio file, inside the run's folder or outside it, is downloaded whole with the phone's key in the request header before it plays (a media element cannot send the key, and the key is never put in a URL), and meanwhile the viewer shows the loading view (`MediaLoadingState`: a spinner, "Loading video…", "Loading audio…" or "Loading file…", and "4.1 of 9.7 MB" when the node declared the file's length, else "4.1 MB"), never "Video URL is not available." (autobyteus-572). A large video therefore takes as long as its download and sits in the phone's memory; it cannot be skipped through until it has loaded.
  - **Settings** (`MobileRunSettings`, autobyteus-458; for every run since autobyteus-522) is in the ⋮ menu of every run the phone opens, as its last entry (below Computers when that is shown; it followed Activity until autobyteus-534), whatever its kind: a standalone agent, a Team's member, an Org's agent or Org Team member, a task agent or a task team's member (under an agent, a Team or an Org), and a run on another node (`mobileRunSettingsScope`). It shows the run's status dot, name and "<status> · in <Team>", and the Runtime and Model rows of New run (the same names, lists and model settings, from the same stores) with **Save**, which change the opened agent's own runtime and model in the run that holds it: a task agent's own run, that member in its Team or task team, an Org agent in the Org run; a task agent under a Team member changes only that task agent. For a stopped run, choosing another runtime clears the model; Save is enabled only for a changed selection with a model, saves through the node's stopped-run update and returns to the conversation; the change applies at the next message. A refused Save shows the node's message in a red card and changes nothing. While the opened agent is live (idle or working) the rows and Save are disabled and the name row has the desktop's red stop icon ("Stop run", or "Stop <member>" for a Team's or task team's member): one tap stops it (the task agent's own run; for an Org's agent or Org Team member the Org run; for a Team's or task team's member only that member, while its Team keeps running, `stopTeamRunMember`, autobyteus-729; never the run that delegated it) with no confirmation, then the rows open, and the phone stays on Settings (`useRunStopAction` with `shell: 'mobile'`; its default is the desktop). For a run on another node there are no rows and no Save: under the status line, "This run is on <node>. Its runtime and model can be changed only on that node." (the peer protocol has no such change). For a Team's member a switch at the top chooses **This agent** or **Team settings** (autobyteus-729): the Team's own rows (changeable once the Team is stopped), then its **Members**, each with its status dot, name and current settings. A tap on a member opens its Runtime, Model and model settings under its row and another tap closes it; several can be open (autobyteus-896). A change there is that member's own, saved with **Save**; a stopped member can be changed while its Team runs, a running member opens with its rows disabled and "Stop <member> to change its settings.", and Save stays off while any changed member has no model.
  - **Text size** (Standard 17 by default and the smallest, Large 19, Largest 21 px; autobyteus-506, moved to the run list and made phone-wide by autobyteus-525, the smaller Small step removed by autobyteus-534) is chosen under the **Text size** header of the run list's menu and applies at once to every phone screen, the menu staying open so the change can be seen. It is kept on the phone (`autobyteus.phone.textSize`) and applies from the first screen after a restart. A value the phone does not know, such as the `small` that earlier builds could keep, reads as Standard: the page opens at Standard with Standard marked, and the stored value and every other stored setting are left as they are. The step's px is the conversation's text size; every other screen scales by step/17 through the root font size (16 px × step/17), so Standard is the sizes the phone had before the setting. The phone page takes its step as the source of the app font owner (`appFontSizeStore.initializePhoneTextSize`, chosen once by `plugins/06.appFontSize.client.ts`), which also sets the file viewer's Monaco size (14 px × step/17, rounded); the desktop's **Settings → Display → App font size** is the source everywhere else and never reads the phone step. Text the shared components set in fixed px follows through `assets/css/phone-text-size.css` (phone only). Run names and subtitles stay on one line and end with an ellipsis at Largest on a narrow phone; tap targets stay at least 44 px at every step. The three step buttons show their own letter in fixed px (16, 19, 22).
  - **The conversation** has the phone's own layout (`assets/css/phone-conversation.css`, phone runtime only): 12 px margins, no avatar column, a 22 px avatar and name once per speaker turn (on the person's own messages, "You", the avatar is their picture from Settings → Profile when this node has one, else the person icon, autobyteus-674; a run another node runs shows the icon, and the phone has no Profile section), 17 px / 1.5 type at Standard (`1.0625rem`, so 17, 19 or 21 px at the three steps). Another agent's message shows as on the desktop, with its arrow and message-type line (the founder's decision, autobyteus-458 SR-004). A picture an agent names by file path in its answer shows as on the desktop (autobyteus-1002): it is read from the paired node (`GET /rest/node-files/content?path=`) with the phone's key in the header, the pictures of an answer one after another, each shown when it is complete. What the person reads does not move for it, and a picture above it waits until the page is still. In a run on another node, and for a file that is missing, the icon of a missing picture and its name show instead ([Pictures in a conversation](./content_rendering.md#pictures-in-a-conversation)).
  - **Activity** lists the open agent's background tasks above its tool calls, when it has any (`MobileBackgroundTasks`, autobyteus-473): each with its description (or command), Running / Completed / Failed / Stopped, one line on how it ended ("exit code 1", "Stopped: it reached its time limit — not a failure of the command", "Stopped: the computer was low on memory", "Stopped: the run ended"; with neither a reason nor an exit code, the runtime's summary; `utils/backgroundTaskEnd.ts`, autobyteus-483) and when it started; newest first; live. It is the desktop Background Tasks panel's data (`useBackgroundTaskPanelView`, `agentBackgroundTaskStore`), so tasks started before the phone opened the run are listed too. A runtime that does not report background tasks shows none. When the list sees its run's status go from live to Offline (an observed stop; Error does not count), the tasks still shown running end as Stopped with "Stopped: the run ended", also when the node's own end update for a task was lost, because the node answers a stopped run's task view as inactive and a lost update cannot be read back (autobyteus-609; the desktop's Background Tasks panel does the same). A list opened after the stop shows what the node last reported. A task unfolds in place on a tap: its title (its description or command) and its end line show in full (autobyteus-590). The tool calls below show how the desktop Activity panel presents them, with the phone's own layout (autobyteus-590, absorbing autobyteus-586):
    - A **tool call** row shows its name and, below it, the shared summary of its current arguments (`getToolDisplaySummary`, the summary the desktop conversation's tool card shows: a command without a leading `cd <folder> &&`, a file, a search query or pattern, "→ <recipient>" for `send_message_to` and `delegate_task`, the Task key for the Task tools; at most two lines; nothing, and never the tool name a second time, when there is nothing to summarize). Arguments that arrive after the row appeared update it, and Antigravity's own tools (`write_to_file`, `replace_file_content`, `grep_search`, `find_by_name`, `list_dir`) show their file, query, pattern or folder.
    - Its status never relies on color alone: a success is a small check icon (accessible name "Success"); every other status shows an icon and its word (Failed, Running, Review, Denied, Approved, Parsed, and Stopped with a stop icon for a call the user interrupted, autobyteus-609), the desktop's words (`utils/activity/toolActivityPresentation.ts`). A failed call also shows a short excerpt of its error.
    - A tap opens the call's **details** full screen over the list (`MobileActivityDetail`, a history entry `screen=activity&activityItem=<id>`: Back returns to the list at the same scroll place): its status, the full summary, and the sections it has, in order: Arguments, Logs, Result, Error (indented JSON or lines, wrapping, monospace; the failed call's full error); a call the user stopped shows its "Tool execution interrupted." text as a neutral Note section, not as an Error, on the desktop's Activity card too (autobyteus-654 L7). They update live while the screen is open: a running call's Logs grow and its status changes to Success or Failed in place.
    - A **memory compaction** row shows its phase and a short summary and opens its rows the same way (`utils/compactionActivityPresentation.ts`), including its error.
    - The summary, the status and the details sections are built by the same functions on the desktop and the phone (`utils/toolDisplaySummary.ts`, `toolActivityPresentation.ts`, `compactionActivityPresentation.ts`); the desktop reads them too (the conversation's tool cards the summary; the Activity panel's tool and compaction items the status words, the details sections and the compaction rows), so a change to one of these is a change to both surfaces.
  - **Attachments** in sent messages and in the composer's draft (autobyteus-450) work as on the desktop:
    - An image shows as a thumbnail, loaded with the phone's key (`useAuthorizedObjectUrl`).
    - A tap opens the phone's viewer and never sends the page to the node's file URL (`useMobileAttachmentOpening`):
      - an uploaded file opens on the Files screen (`screen=files&contextFile=…&contextFileName=…`);
      - a path attachment opens as a file link does;
      - a path of a run on another node shows "This file is on <node>, where this run runs." and opens nothing.
  - **The phone viewer** (`MobileFileViewer`) zooms PDFs and images by touch (autobyteus-472): a PDF pinches from page width (1×) to 3× around the pinch point and is drawn again at the new width, so its text stays sharp; one finger scrolls through its pages and pans; a double tap switches between 1× and 2× at the tapped point (`usePdfPinchZoom`). An image pinches from fit to 4×, pans, and a double tap switches between fit and fill (`usePictureZoom`, the Computers view's zoom). The page around the viewer never zooms. While a file stays open, a reload of the same file keeps its zoom and position: a live refresh redraws it in place (autobyteus-452), and opening the same file again while it is shown keeps them too (`useViewerZoomMemory`; a PDF's place is put back only once every page is laid out again). Closing the viewer (Back) ends it: the file opened again later, or another file, starts at 1× and the top (autobyteus-472 SR-004). A loaded PDF or image has **Download** in the bar (`useMobileFileDownload`): in the Android app the file goes to the phone's Downloads through the shell bridge (`saveFile`, below); in the iOS app the system share sheet offers it (Save to Files, Save Image); in a browser it is the browser's download. A browser (not the apps) also offers **Download** for the other files read by URL (video, audio, a spreadsheet) and for a file the viewer can't show, which says "This file can’t be shown on the phone." (autobyteus-101); a text file shown as text has none.
    - A file the viewer cannot open shows one plain message with **Retry** (autobyteus-572): a broken download or a missing path ("The file preview could not be opened.", "This file was not found on the computer."), and a video or audio player's own failure ("This video could not be played.", "This audio could not be played."). Retry reads the file again, so a file created or restored meanwhile then opens. There is no Retry for a path that is a folder, nor for a file of another folder that the open agent's Files cannot read.
    - Back returns to the conversation.
  - Each explicit open of a file reads it again, so it shows the file's current content. An open workspace file also refreshes by itself when it changes on disk, including images and PDFs and files in folders never expanded (autobyteus-452); see [File Explorer](./file_explorer.md). A node file opened by absolute path does not.
- **A failed turn** (autobyteus-83) — a turn that ended with an error shows one failure card at that turn in the run's conversation (a usage limit also shows when the limit resets, in the viewer's time zone), with **Continue** and **Switch model** on the latest failed turn's card (a signed-out card also offers **Open Accounts**, below, until another account is in use); the picker uses the phone’s Settings rows for Runtime, Model and the selected model’s options. Only alternatives that can run now on the paired node appear. Configure follows the switch; if a draft conflicts, use Refresh to see the new values. The run's dot and word read Error in the run list, also for a stopped run whose latest turn failed and for a Team or an Org holding such a run. The phone uses the desktop's card and status helpers; see [Agent Execution Architecture](./agent_execution_architecture.md#a-failed-turn-the-card-continue-and-switch-model).
- **New run** — an agent run only: Agent, Folder (with "Open a folder by path", an absolute path on the paired node; a path that is not an existing absolute folder there is refused with the reason under the field, such as "No folder at this path.", and nothing is registered), Runtime, Model and Auto approve tools, each choice a bottom sheet. Agent is preselected: the agent of the run opened before, else the Project Task Manager, else the first agent. **Create run** creates the run and opens its conversation for the first message.
- **Applications** (autobyteus-781) — **Applications** in the run list's menu (on every paired node, not in the demo) opens the node's installed applications; a tap opens one full screen, on an iPad in the right pane beside the run list. The phone starts a stopped one, reloads its page, asks before it opens an outside link in the phone's browser, lets you dictate into its chat (autobyteus-39; [App chat dictation](./applications.md)), and configures it (runtime, model, folder, settings; keys are shown, never entered). Installing, updating, removing, Stop and link trust stay on the computer. Details: [Applications On The Phone](./applications.md#applications-on-the-phone-autobyteus-781).
- **Accounts** (autobyteus-902) — **Accounts** in the run list's menu (on every paired node, not in the demo) shows the provider accounts of the node's runtimes and switches the account a runtime's agents use, among the accounts already signed in on the computer. A line means what it means on the desktop's [Agent Runtimes](./settings.md) page (green: in use; amber: in use but signed out; the two share `agentRuntimesPresentation.ts`); DeepSeek Harness and runtimes that are not installed are not listed. Signing in, adding and removing accounts stay on the computer. A tap on a line with **Switch** asks first, naming the node, how many running agents will stop and that those working or at the usage limit continue by themselves. Opening the screen starts a check of every sign-in, and the phone reads the node again every 3 s while the screen is shown (**Check again** starts a new check). The phone never infers a switch from its own request: it says what a switch came to only after a reading begun once the answer was known and, when the answer was lost (the request broke, or none came), only once the node says that no account change runs (`accountChangeInProgress`); until then the runtime's lines are neutral. A reading is given up after 5 s; after two missed readings (one, on the first after opening the screen or bringing the page back) the screen says that the node can't be reached, and the phone's own connection check runs. Nothing of it is stored on the phone. Owner: `composables/mobile/useMobileAccounts.ts`; screens: `components/mobile/accounts/`.
- **Connection sheet** — the paired node's name (no address, host or URL: autobyteus-433), its state with a refresh icon while it is reachable and **Retry** when it is not, **Switch node** in the Android and iOS apps (it opens the app's node list; the shell bridge, below), and **Unpair from <node>**. In the demo the sheet is the demo sheet instead (below). The sheet lists no peer nodes; runs on other nodes keep their node chips in the run list.

### Trusted private HTTP and Android 15

- On the documented trusted private HTTP pairing the page is not a secure context, so `crypto.randomUUID` is missing. Message, command and client ids come from one helper, `utils/randomId.ts` (`createRandomId()`), which builds the same UUID from `crypto.getRandomValues` there.
- Android 15 draws a targetSdk 35 app edge-to-edge. The Android shell pads its screens with the status bar, the navigation bar, a display cutout and the keyboard (`ui/SystemBarInsets.kt`), so the phone's bars, ⋮ and the composer stay visible and tappable and the composer stays above the keyboard. Inside that padded WebView the page's `env(safe-area-inset-*)` reads 0, so the phone's CSS adds no second padding; before Android 15 the window keeps the bars apart and nothing moves.

### Ownership

The phone keeps no model of its own. It reads the desktop's owners: `runListStore` and the shared disclosure (`useRunListDisclosure`), the collaboration, Team and Org row sources, the shared open actions in their `shell: 'mobile'` mode (they select or open and do no navigation), and `activeContextStore.activeWorkspaceTarget` for what is open. The screen state lives in `/mobile`'s route query, written only by `useMobileNavigation`, so the system Back key walks file/reference → view → run → list. The open Org's keys (`agentOrgRouteQuery`) are kept on the list entry too, so the list still marks it after ←; an open agent run or Team subject is named by its run list row (`row=<MobileRunTreeRow.key>`, a tap or **Create run**, autobyteus-435), carried by every later screen. A run created with **Create run** is a draft (`agent:temp-…`) until its first message; then `useMobileRouteRunSync` replaces the current entry's `row` with the node's run, and does the same for an entry pushed before the send when Back returns to it (the desktop chat's promotion rule, `useDraftRunPromotionRouteSync`). A reload before the first message shows the list. A page that starts on a screen whose `row` is not open (a reload, Android's restore after process death) reopens it (`useMobileSubjectRestore`): the screen says "Opening…" until the reads the row needs have settled (the first history read; a delegated row's host view), then the same open as a tap runs; a row not listed then gives the list, and a failed read gives the list with its connection state. The pending open is `mobileRunOpeningStore`.

Mobile **Auto approve tools** writes the existing `autoExecuteTools` launch-config field; it must not create a mobile-only approval flag or change backend approval semantics. For `antigravity_cli` the switch is on and locked, because Antigravity always runs with auto-approve.

The interactive Terminal is not a mobile Phone Access surface. Historical terminal-command tool output can still appear as read-only Activity content, but mobile users must not see a terminal tab, Tools tab, or command-entry path. The paired node's desktop is offered as the **Computers** view (see [Node desktop on the phone](#node-desktop-on-the-phone)).

## Mobile UX Contract

This contract is limited to the `/mobile` phone shell. Compact-copy policy belongs in mobile presentation code and must not change desktop journeys, core stores, backend services, GraphQL/REST/WebSocket contracts, or runtime behavior. Shared monitor layout changes for the mobile shell must either be mobile-opt-in or behavior-neutral for existing desktop callers.

The approved UI/UX specification of autobyteus-277 is normative for the phone's layout, copy and states. Only what its "What Is Not On The Phone" list puts on the phone appears; the rest is simply absent, with no explanatory text: no Home, no "Switch work" sheet, no tabs, no Workspaces or Projects views, no Team or Org start, no Stop/Archive/Delete on rows, no Files filters and no Attach on an opened file. Every screen is a full-viewport column (`100dvh`) that respects the safe areas; touch targets are at least 44×44 CSS px and nothing scrolls horizontally at 360 px.

**Reading a run on a phone.** Tap plain conversation text or empty space to fold the message box into the keyboard button at bottom right. If the keyboard is open, that same tap closes it, even when you’re typing in a request card. To hide just the keyboard, use Back on Android or the check mark on iPhone. Tap the button to resume typing. A blue dot and the button's accessible name tell you when input is waiting, including an attached file. Stop remains available on the left while the agent works, even with a draft.

Scrolling, selecting text, holding down, tapping controls or an agent's request card, and dictating don't fold the box. The corner buttons hide while you type in a request card. Switching runs or getting a message back that couldn't be delivered opens the box. Runs without a composer have no button.

In the mobile runtime, `usePhoneComposerFold` applies when the shorter screen side or the window width is below 600 CSS px. This includes landscape phones, not a full-size iPad. `AgentEventMonitor` hides the existing form without unmounting it. Reopening shows and focuses it inside the same tap for iOS, then blocks pointer taps on the form for half a second so a second tap can't send. `AgentConversationFeed` follows a resize only if already at the latest message; a reader further up keeps their place. `MobileRunTargetView` requests `interactive-widget=resizes-content` for the run screen and restores the previous viewport on exit. Android keeps the header visible; WebKit can pan it out of view while typing.

**Text fields and the keyboard (autobyteus-738).** WebKit zooms the page when a focused text field is under 16 px, and keeps the zoom after the keyboard closes. So the phone's own text fields use `text-base`, and the shared composer and its mention highlights read `--composer-font-size` (15 px by default, as on the desktop), which only the `/mobile` root (`MobileRemoteAccessShell`) sets to `1rem`. A new phone text field keeps at least 16 px. The viewport keeps pinch zoom (no `maximum-scale`, no `user-scalable=no`). WebKit also scrolls the document to show a focused field and keeps part of that scroll: when focus has left every text field, the page goes back to where it was before the field was focused (`composables/mobile/useMobileKeyboardScrollRestore.ts`, mounted once by the shell; it owns the document's scroll only, not the conversation's).

Do not reintroduce mobile Tools/Terminal copy or controls. Any future mobile tool surface must go through a separate security and UX design (the Computers view went through one: autobyteus-394/407).

## Browser/PWA App Shell Metadata

The `/mobile` route links lightweight browser install metadata through `mobile.webmanifest`, mobile icons, standalone display mode, and theme-color/head tags. This metadata is intentionally limited to app-shell presentation for browser users; it does not add a service worker, offline authenticated cache, alternate API protocol, or cached credential path. If future work adds offline behavior, it must be designed separately so paired credentials and protected node data cannot become stale or broadly cached.

## Network Model

AutoByteus does not require or special-case a VPN vendor, and Phone Access never installs, runs or configures Tailscale or any other network software; the computer's own Tailscale app is never touched. Phone Access only requires that the phone can reach the address in the QR. The optional Tailscale extension (Settings → Extensions) is separate and not a way to connect below: it runs AutoByteus's own userspace network program so that nodes find and pair with each other and the desktop reaches them (autobyteus-server-ts `docs/modules/private_network.md`). A phone with the Tailscale app on the same tailnet reaches such a node at its private address, on home Wi-Fi and on mobile data.

The node reports the network facts of the computer it runs on (`GET /rest/remote-access/network`; the rules are in `autobyteus-server-ts/docs/features/remote_access.md`, Node Network And Ways To Connect). The desktop turns them into four **ways to connect**, in this order of preference:

The **Your VPN** network provider extension (Settings → Extensions → Network providers) shares its name with the third way below and is a separate thing: it lets a node accept, find and pair with AutoByteus nodes on a VPN, and while it is in use the node also admits clients from that VPN.

| Way (`connectionWay`) | Address used | Trust decision |
| --- | --- | --- |
| Company address (`company_address`) | The node's configured address (`AUTOBYTEUS_SERVER_HOST`), or one the user types ("Enter the address your IT gave you") | None: typing it and pressing **Use this address** is the decision |
| Tailscale (`tailscale`) | The node's Tailscale HTTPS name when it reaches this node, else its Tailscale address (`100.x`, confirmed by a `.ts.net` reverse name, a `tailscale*` interface, or Tailscale's IPv6 address on the same interface; on an interface with a hardware address only in the Windows app's mirrored WSL and for a single-address lease) with the node's port | None: Tailscale encrypts device to device |
| Your VPN (`vpn`) | A private address on a tunnel interface (WireGuard and similar, also Headscale, NetBird, Netmaker) with the node's port | None |
| Same Wi-Fi or LAN (`local_network`) | The computer's local address with the node's port, default-route first | Asked once per local network: "Allow phones on this network?" |

- Except for the Windows mirrored IPs below, every address is checked before it goes into a QR: `GET <address>/rest/remote-access/status` must answer with the node's own `nodeId` within 2 s. A way is ready when one of its addresses passes. For the desktop's own node the check is a connection from this computer to its own address; the node admits it as this computer even before the owner allowed that network, so the first setup over Wi-Fi reaches "Allow and show QR code", while another device on that network stays refused until the owner allows it ([Node Access Model](../../autobyteus-server-ts/docs/design/node_access_model.md) NA-3).
- A node on another computer that has not yet accepted this Wi-Fi/LAN network answers its Same Wi-Fi/LAN address with a refusal (`403 NODE_NETWORK_REFUSED`) rather than looking merely unreachable. The panel names that refusal and reaches **Allow and show QR code** on it too, before the address is confirmed; a timeout, an unreachable address, or an answer from a different node never does.
- Never offered: loopback, link-local (`fe80::`, `169.254.*`), container-internal and bridge addresses, IPv6 addresses, and public plain-HTTP addresses. An unconfirmed `100.64/10` address is treated as a local-network address.
- The "Allow phones on this network?" answer is kept per local network, recognised by its network ID (`gw_<hash>` of the router's hardware address, or `this-computer` when it cannot be read), and shared by every node on this computer. On a new network the desktop asks again. **Wi-Fi/LAN allowed on this network** in the tab turns it off again.
- Platform priority: macOS and Linux hosts are checked for Tailscale, VPN and network recognition. On Windows an unrecognised VPN is treated as a local network and asked, and the answer is kept per computer.
- The node's URL policy still refuses public HTTP and phone-unreachable local-only hosts (`localhost`, `127.*`, `0.0.0.0`, `::1`, `host.docker.internal`), also for a typed company address.

For phone/mobile clients, the app-level pairing credential is still required; a private network or VPN is not treated as sufficient mobile authorization by itself. Desktop/Electron remote-node access to the full backend is separate and follows the trusted private-network product model documented below.

## Server Base URL vs Mobile URL

Phone Access keeps two URL identities separate:

- **Canonical `serverBaseUrl`:** the internal node API base used for REST, GraphQL, and WebSocket calls. It is the origin plus any deployment base path, without `/mobile`, `/rest`, `/graphql`, `/ws`, query, or hash.
- **`mobileUrl`:** the user-facing phone shell URL derived by appending `/mobile` to the canonical server base.

A typed company address may be a mobile shell URL. The node normalizes every address before creating the pairing payload:

```text
Input:              https://desktop.tailnet.ts.net/mobile
Stored serverBase:  https://desktop.tailnet.ts.net
QR/mobileUrl:       https://desktop.tailnet.ts.net/mobile?pairing=...
Status/exchange:    https://desktop.tailnet.ts.net/rest/remote-access/...
```

Deployment base paths are preserved:

```text
Input:              https://gateway.example.com/autobyteus/mobile
Stored serverBase:  https://gateway.example.com/autobyteus
QR/mobileUrl:       https://gateway.example.com/autobyteus/mobile?pairing=...
```

## Connecting a phone

The same steps work in every node's window: the desktop's own node, a Docker node, or a node on another machine.

1. Open the node's window (for a Docker node or a node on another machine: add it in **Nodes -> Manage Nodes**, then click **Open**) and go to **Nodes -> Phone Setup**.
2. The panel shows the four ways to connect as tabs (**Same Wi-Fi or LAN**, **Tailscale**, **Your VPN**, **Company address**; while the node's network is AutoByteus VPN, the third tab carries that name, see [On AutoByteus VPN](#on-autobyteus-vpn)). Each tab says whether it is ready on this computer, how it works, and When / Setup / Safety in plain words. The best ready way is selected and marked **Recommended**.
3. Press the tab's **Show QR code**. When Phone access is off the button reads **Turn on and show QR code**; the press turns it on. On **Same Wi-Fi or LAN** the first press on a network is **Allow and show QR code**, the "Allow phones on this network?" decision. On a node that has just refused this network, the same button allows it, then re-checks for a few seconds while the node admits this computer; the code shows once the address answers with the node's ID. If it never does, the node says so, and the allow is taken back so the next press asks again.
4. The QR appears with one line on how the phone will connect ("Works anywhere through Tailscale", "Works through your VPN", "Works on this network", "Works through the address set up for this node (…)"), its remaining time ("Valid for 5:00") and **Close**. The QR holds only that tab's best ready address.
5. Scan it with the AutoByteus Android app: the phone connects with no other input. A phone without the app scans it with its camera: the browser opens the node's page, which pairs with one **Connect to <node>** tap and offers **Get the Android app**.

The code's life on the desktop:

- **Close**, another tab, **New code**, leaving the panel or turning Phone access off discards the code on the node (`DELETE /rest/remote-access/pairing-sessions/:sessionId`); a phone using it is refused.
- After five minutes the panel says "This code has expired" and offers **New code**. A used code is refused.

The phone's name for the node comes from the QR: the desktop's own node is named after this computer (for example "MacBook Pro"); every other node keeps its name from the Nodes page, unless that registry name is itself an address (a bare host, an IPv4 address, a `[...]` or colon-containing IPv6 literal, or anything with `://`) rather than a chosen name — a Docker node is still often added from its access code address. Then: a Docker node on this computer is named "<this computer's name> — Docker <port>" (or "Docker <port>" without a known computer name); a node in a container on another computer is named "Docker <port>" (a container ID is not a name); any other node falls back to its own network report's computer name, or to the registry name when that report could not be read (`phoneFacingNodeName` in `utils/phoneAccess/phoneNodeName.ts`). Phone Setup never renames the entry itself.

Per kind of node:

- **The desktop's own node:** the addresses are this computer's. **Advanced** in the Tailscale tab shows, when Tailscale runs but its HTTPS name does not reach this node, the one command that gives the node an `https://` name on the tailnet (`tailscale serve --bg <port>`), with **Copy** and **Check again**. AutoByteus shows it and never runs it, and never offers `serve reset`, which would remove the user's other Serve mappings. The port is 443, unless Tailscale Serve already maps another port to this node (an existing mapping always wins) or 443 is used by something else, in which case the lowest free port from 8443 up is proposed instead.
- **A Docker node on this computer** (the node runs in a container and the desktop reaches it on loopback, or at one of this computer's own addresses: its Tailscale, local network or VPN address, as for a node added from its access code; `recognizeNodeKind` in `utils/phoneAccess/phoneConnectionWays.ts`, autobyteus-22). This computer's Tailscale and network facts come from the desktop's own node, never from the container, so a Tailscale way is ready when this computer's Tailscale reaches the node. The addresses are this computer's addresses with the port the node is published on, each checked to reach the Docker node. A node published only on `127.0.0.1` gets "<node> isn't reachable from other devices. Publish its port on this computer's network, then try again." Its Advanced command proposes its own HTTPS port: an existing Serve mapping to this node wins; otherwise its preferred port (8443 + the order Docker nodes registered at a loopback address on this computer were added, so it does not take the desktop's 443) when that is free, else the lowest free port from 8443 up (`chooseTailscaleServePort` in `utils/phoneAccess/tailscaleServeCommand.ts`). When Tailscale Serve's own status cannot be read, or every port up to 8542 is already used, the panel keeps the preferred port (or 8443 with none) but adds "Check that this port is free first: run `tailscale serve status`." under the command, since it could not confirm the port is actually free. The "Allow phones on this network?" answer is kept by the desktop's own node, for every node on this computer.
- **A node on another machine:** the addresses are that node's own and the address the desktop reaches it at, each checked. When none can be checked, every tab is not ready and **Company address** offers "Enter the address your IT gave you"; a typed address that does not reach the node gets "This address doesn't reach <node>." and no code. That node keeps its own "Allow phones on this network?" answers.

- **Windows, where the desktop's own node runs in WSL** (autobyteus-792): under WSL's default NAT networking only this PC reaches it, so the panel shows **Let other devices reach Your AutoByteus** instead of codes (a VPN the owner runs keeps its code above that card, [On AutoByteus VPN](#on-autobyteus-vpn)): two `.wslconfig` lines for mirrored networking, one Hyper-V firewall command, and **Restart WSL and AutoByteus**, which stops every WSL Linux on the PC once. The app copies them and changes nothing itself. In mirrored mode Windows cannot reach its own node on its Wi-Fi or Tailscale IP, even when other devices can. The desktop skips these two IP checks only for its own node. **Same Wi-Fi or LAN** follows the "Allow phones on this network?" answer. **Tailscale** uses the address the node recognises, with the node's port. The desktop still checks the HTTPS name through Tailscale Serve and prefers it when it answers with the same node ID. Without a Tailscale address the way stays unavailable. For a Docker node on the same PC, the desktop reads this PC's addresses itself to recognise it.

The pairing exchange and paired-device records belong to the node whose window made the code. Docker bridge and LAN addresses are never treated as loopback owner trust.

### On AutoByteus VPN

A VPN the owner runs (the extension's `ownerRun`; autobyteus-945) gets a phone in two steps, one code each
(autobyteus-951). The WireGuard code is on the VPN's own page (Settings → Extensions), which draws it and shows when the
phone is on the VPN. This tab (`components/settings/phone/VpnPhoneSetup.vue`) shows only AutoByteus's code. It carries
the provider's name and is **Recommended**.

- **What it says** comes from the node's `GET /rest/private-network/phones` (every 2 s while the tab is open): one
  sentence and the button that helps, the first that is true for any phone (`utils/phoneAccess/vpnPhoneStep.ts`): a phone
  on the VPN waits for AutoByteus (**Show QR code**); a phone needs a new WireGuard code (**New code**); a phone's switch
  is off; every phone is connected; no phone yet (**Add a phone**). A phone that connects while the tab is open is named
  first.
- **Add a phone**, **Add another phone** and **New code** open the VPN's page with its panel open
  (`/settings?section=extensions&extension=<id>&add=phone` or `&renew=<device>`).
- **AutoByteus's code** is laid out as step 2 of that path (`PhoneCodeBlock.vue`). When AutoByteus on the phone is
  opened it also offers the computer by name and pairs with one tap (the node's `added-phone` routes, once, within 30
  minutes of the WireGuard code).
- **Next: connect AutoByteus** on the VPN's page (`openPage`) opens this tab with the code already there, unless Phone
  access is off. One press shows one code: the panel reads the request once and takes it out of the address.
- **On a computer that joined**, phones are added where the VPN runs; the tab says so and shows the code.
- **An extension older than contract 9** on the computer that runs the VPN: the tab asks to update it, since its page
  cannot add phones yet.
- The `vpn` way's address is the node's VPN address with port 8000 (`utils/phoneAccess/ownNetworkAddress.ts`). It is
  ready without a probe: the VPN runs inside the node, so this computer is not on it.
- While no phone can be added (the VPN's program does not run, or this node is not on the VPN yet), the tab says why and
  asks again every 2 s.
- **In the Windows app** the computer only joins a VPN, so it gets the usual code. With WSL's mirrored networking the tabs
  are as elsewhere. With NAT networking there are no tabs: the block stands above the WSL card under the VPN's name, and
  the panel selects the `vpn` way after every load, so that the code is made for the VPN address. A phone on the VPN
  reaches the node through the VPN's server, not through Windows' network.

## Trusted Remote Node Access vs Phone Credentials

Remote node windows have two separate authority boundaries:

- **Desktop/Electron remote-node access:** the full backend is intended for trusted private networks such as LANs, company VPNs, or tailnets. The default active flow does not add a user-facing setup secret before desktop/Electron can use a registered remote node. Do not expose the full backend directly to the public internet; strict owner pairing would be a separate future opt-in design.
- **Phone/mobile credential:** the Phone Access QR pairing exchange returns a separate `mra_...` mobile credential to the phone. Mobile REST and GraphQL use the mobile credential as a bearer token, and WebSocket uses the same credential in the `access_token` query parameter.

Mobile credentials must not authorize owner-management routes such as settings changes, pairing-session creation, device listing, or revocation. Pairing payloads contain a short-lived one-time code and server base URL, not desktop owner authority. Credential-bearing URLs, pairing payloads, mobile credentials, and authorization headers must be redacted from logs and diagnostics.

## Pairing codes

Pairing codes are short-lived (five minutes) and single-use. The long-lived credential is returned only to the phone after the code exchange. The QR holds no long-lived secret.

Official Tailscale references for the optional secure web address:

- [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve)
- [HTTPS certificates](https://tailscale.com/docs/how-to/set-up-https-certificates)
- [MagicDNS](https://tailscale.com/docs/features/magicdns)

## Paired Phone Behavior

A paired phone stores its session in browser/WebView `localStorage` under the mobile web origin. That is acceptable for the current Phone Access MVP but should be treated as less protected than native secure storage. The current native Android/iOS wrappers deliberately load the same `/mobile` shell and do not persist `mra_...` credentials natively; the iOS wrapper saves only node profile metadata. Any future native credential-storage hardening should be designed separately with backend authorization changes.

Because this storage is origin-scoped, a phone paired through one way keeps that address: a phone paired on the home Wi-Fi does not switch to the Tailscale address on its own (one node at several addresses is follow-up work). For a phone that travels, use the **Tailscale** tab: with Tailscale on the phone, that address also works at home. The native Android/iOS wrappers save the clean `/mobile` URL profile, not the one-time `?pairing=` URL.

After pairing, the mobile shell:

- restores the paired node session on reload;
- checks `/rest/remote-access/status` for reachability and Phone Access state;
- on opening, **Retry** and **Check**, checks its own credential with one request to the node (`mobileNodeSessionStore.checkCredential()`); the connection state comes from that answer only (see [Revocation and Disable Semantics](#revocation-and-disable-semantics) for what the phone shows). The 5 s run-list poll never sends it;
- opens the agent package definitions feed only while paired, to the paired node with its credential; an unpaired phone page opens no feed socket (the desktop window keeps its feed);
- holds the post-pair transition in a checking state until status and the run history refresh, so the run list is not shown with stale or unknown node status after successful pairing;
- sends bearer credentials on protected REST/GraphQL requests;
- appends the credential as an `access_token` query parameter for WebSocket connections;
- uses authorized fetch helpers for media, file, artifact, team-reference, and application setup resources;
- keeps server-owned agent/team/workspace routes reachable when those routes accept paired mobile credentials.

The local **Unpair from <node>** action deletes only the phone's local session for that node and returns the UI to the pairing bootstrap without leaving the run list or post-pair checking state active. It does not revoke the server-side device record; use **Revoke** in the desktop's **Connected phones** list to revoke credentials on the node. Failed or expired pairing exchanges likewise stay on the pairing bootstrap and must not write a local mobile session.

### Pairing page

`MobilePairingBootstrap.vue` handles `/mobile?pairing=<payload>`:

- **In the Android or iOS app** (the shell bridge answers): it pairs at once, with the phone's model name as the device name, then tells the app it paired. A failed exchange shows the reason with **Scan again** and back: "This code has expired. Make a new one on your computer." (expired, or closed or replaced on the desktop), "This code was already used. Make a new one on your computer.", Phone access off, or the node did not answer.
- **In a browser:** the page shows the node's name, **Connect to <node>** (one tap pairs) and **Get the Android app**.

### Shell bridge (Android and iOS)

The Android and iOS apps give the page one object, `window.AutoByteusShell` (`utils/remoteAccess/shellBridge.ts` on the page; in the apps `web/ShellBridge.kt`, androidx.webkit web messages, and `Shell/ShellBridgeHandler.swift`, a `WKScriptMessageHandler`, autobyteus-279). The contract is the same in both apps. Only the main frame of the open node's origin (on iOS also of the demo's origin) gets it; sandboxed frames and other origins do not. The page uses it to ask for the phone's model name, the number of saved nodes and the open node's name as the app shows it on its first page (`hello`; `nodeName`, `""` when the app has none), to report that it is mounted (`{ type: 'pageReady' }`, sent once per document by `MobileRemoteAccessShell`; only this shows the page in the app or closes the app's overlay over it, and WebView's error page cannot send it), to report a successful pairing with the node's name (the app saves the node only then), to ask the app to show its node list (**Switch node**) or its scanner (**Scan again**), and to turn the Computers view's desktop full screen on or off (`{ type: 'desktopFullScreen', on }`, sent only by `composables/mobile/useDesktopFullScreenDisplay.ts`). It carries no credential, except for one message: each node's credential stays in that node's page, and only `playMedia` hands it to the app, for that one playback (the paragraph below). A PDF or image open in the phone viewer can be handed to the app to save (`{ type: 'saveFile', fileName, mimeType, base64 }`, autobyteus-472): the app accepts only a PDF or an image under a plain file name whose extension matches the type (no folder, at most 200 characters), saves it to Downloads (Android 10 and newer directly, Android 8–9 through the system's Save dialog) and shows "Saved to Downloads: <name>" or "Couldn't save the file."; the page reads the bytes with its own request, so no URL or credential is in the message. The iOS app checks the same rules and offers the file with the system share sheet (Save to Files, Save Image) instead of saving it itself; in the Computers view's full screen it turns the phone to landscape as Android does. An older app ignores the message. The demo build adds one message, `{ type: 'leaveDemo' }` (**Leave demo**): the iOS app closes the demo and shows its first screen; Android never receives it.

**Dictating a draft** (autobyteus-848). In the Android and iOS apps, a microphone appears next to Send in a standalone agent, Team member or Org member conversation (and, since autobyteus-39, in an application's agent chat built with an SDK that has it) when the connected node has Voice Input installed, on and ready. Browsers, older apps without recording support and the iOS demo don't offer the microphone. Tap it to grant microphone access and record on the phone. Tap Stop to transcribe (at ten minutes the app does this automatically). The words go into that draft for editing; dictation does not send a message. Leaving the conversation, member, node or app during recording discards the clip. An audio interruption, including losing the microphone in use, also discards it. On Android, if the microphone returns only digital zeros for the entire take (at least one second), the app reports an interruption without uploading. This differs from “No speech detected”: the recording reached the server but it returned no words. In either case your draft stays intact and you can retry. If another device connects and the active microphone keeps working, recording continues. If you leave the draft after Stop, a late answer is ignored.

The native app advertises recording in its shell greeting and returns a single in-memory mono WAV for the recording ID the page started. The page checks availability with `GET /rest/voice-input` and posts the WAV to `/rest/voice-input/transcribe` only on the open node, with the paired credential and no redirect. Neither the credential nor a destination URL goes into a recording command. The phone has no access to the generic extension actions through this feature.

With Voice Input 2.0 the connected node's owner chooses **Built-in** on that computer or **Other server**. In the latter case the node forwards the recording to the configured transcription server; its operator's terms apply. Ask the owner where recordings go before dictating on someone else's node. See the [mobile privacy policy](../../docs/privacy/ios-mobile-privacy-policy.md#microphone-and-dictation).

The voice store chooses its input and destination once per window. On desktop, `computerDictationHome` uses `webAudioCapture` and this computer’s embedded node, even in a remote window. On the phone, `phoneDictationHome` uses `shellVoiceCapture` and the paired page’s own origin. It checks readiness again on resume. The store checks the recording attempt and the draft binding before upload and again before inserting text. Returning to the same member does not revive a cancelled attempt.

**Video and audio** (autobyteus-574, autobyteus-642). The apps play a node video or audio file in their own player (Media3 on Android, AVPlayer on iOS), which streams it by range and keeps what it fetched, so a file starts at once, seeks anywhere and does not download again on a reopen of an unchanged file. Each app says in its `hello` reply which lowercase file extensions its player plays, per kind (`mediaPlayer: { video: [...], audio: [...] }`; Android: video `mp4, m4v, mov, webm, mkv, 3gp`, audio `mp3, m4a, aac, wav, ogg, oga, opus, flac`; iOS: video `mp4, m4v, mov`, audio `mp3, m4a, aac, wav, aif, aiff, caf`). The page reads it once per page in `composables/mobile/useNativeMediaPlayback.ts`; an app without the player sends none, and the page plays every file itself as before, as it does a type the app does not list. The page then hands the app one file with `{ type: 'playMedia', kind, url, title, credential }`: its kind (`video` may turn to landscape; `audio` stays portrait with its title and controls), the absolute URL of a protected file route of the open node, the file's name, and the phone's credential for that node, which only the page holds. Native keeps the credential in memory until the player closes, sends it only as `Authorization: Bearer` to that node's origin, follows no redirect, and never logs, stores or passes it in an Intent or a URL (node access model NA-8). The app ignores a request for another origin or scheme, a URL with user info, one whose path is not under `/rest/` or has a `.` or `..` segment (raw or percent-encoded), and a credential that is not one plain token, so a page cannot make the app send the key to another route or site. It has no reply: a file that cannot be read (a missing file, a refused credential, a player the system recreated) shows "This video could not be played." (or "This audio …") with Back in the app's player. The player's cache (at most 500 MB, the least recently used dropped first, in the app's private cache folder, keyed by node, file and `ETag`, media bytes only) is emptied of a node's entries when the node is removed from the app. Full screen: the iOS player is iOS's own player screen (its close button and the file's name on top, no bar of the app over its controls, autobyteus-647) and turns a wide video to landscape; the Android player's full-screen button turns the phone to landscape with the system bars hidden, and an in-page `<video>`'s full-screen button now does the same (`WebMediaFullScreen`), with the position kept. Where the page and the apps meet, see [Embedded Electron Local Binary Previews](./file_explorer.md#embedded-electron-local-binary-previews) in the Files doc, whose last paragraphs describe the video viewer.

The phone names the open node, never its address (autobyteus-433; `utils/remoteAccess/nodeName.ts`). The header, its accessibility label, the offline banner, "Connected to …", the connection sheet and **Unpair from <node>** use, in order: the app's name for the node (from `hello`, in the Android or iOS app), the session's `nodeName` saved at pairing, else "AutoByteus node". Both apps send in `hello` only a name they know from a QR or a pairing (`""` otherwise, never an address); their own screens show a node without one as "AutoByteus node" (iOS: `SavedNodeEntry.knownName` / `shownName`, as Android's `SavedNodeEntry`). The iOS update from builds before autobyteus-279 turns their placeholder name "AutoByteus Desktop" into "no known name" once at its first start (`SavedNodeDisplayNamePlaceholderMigration`). The pairing page names a QR without a name "AutoByteus node". A session paired before names were kept therefore shows the app's name, not the host. In a browser there is no bridge and `pageReady` does nothing.

## iPad layout

The phone shell follows the viewport width (`composables/mobile/useMobileSplitLayout.ts`), in real use and in the demo (autobyteus-279):

- below 768 px: the phone layout;
- 768–1023 px: the phone layout, with bottom sheets as centered 512 px cards (`MobileBottomSheet`);
- 1024 px and wider: two panes (`MobilePairedShell`): the run list on the left (380 px), and on the right the open run, its views and New run, or "Choose a run" when none is open. The run screen has no ← there.

Rotating keeps the open run. The iOS app's own screens follow the same steps: its first screen is a centered 448 pt column on iPad and its sheets are 512 pt form sheets.

## Your own send and phone Artifacts

- **Your own send** (autobyteus-279 DC-007): after you send, the conversation moves to your message and follows the reply, also when you had scrolled up. Phone and desktop share this (`AgentConversationFeed`, `composables/workspace/useOwnSendFollow.ts`, with the same follow as **Jump to latest**).
- **Artifacts on the phone are read only** (DC-011): no Edit Mode / Preview switch (`ArtifactContentViewer` with `previewOnly`, `MobileArtifacts`). The desktop is unchanged.

## Icons

Every icon the phone screens use is bundled: `plugins/01.localIcons.client.ts` registers the Iconify collections from `assets/icons/phone-icon-bundle.json` at start, and the Iconify API is off in every build, so no screen asks a third party for an icon (autobyteus-279). The bundle is generated from the names in the source: after adding an icon, run `pnpm -C autobyteus-web icons:build`; `icons:check` (and `scripts/__tests__/build-release/buildIconBundle.spec.ts`) fails when a name in the source is missing from the bundle.

## The demo build (iOS)

The iOS app's demo (**Try demo**, the demo QR code, or the link `autobyteus://demo`) is the same phone screens running against a **demo node inside the page** (`autobyteus-web/demo/`, autobyteus-279). It exists for App Review and for trying the app without a computer.

- `pnpm -C autobyteus-web build:mobile-web --demo` builds `dist-mobile-demo/public` with `AUTOBYTEUS_DEMO_BUILD=1`; only then does `nuxt.config.ts` add the demo's first client plugin (`demo/plugins/00.demoBoot.client.ts`). The node's `/mobile` build holds no demo code; `scripts/mobile-build-checks.mjs` checks both outputs, and `scripts/__tests__/others/demoImportBoundary.spec.ts` keeps every product file from importing `demo/`.
- The page's network boundary (`demo/demoTransport.ts`, also `XMLHttpRequest`) sends `fetch`, WebSocket and XHR calls for the demo origin to `demo/DemoNode.ts`, which answers GraphQL, REST and streams from a sample world (`demo/world/`) with scripted runs (`demo/runtime.ts`) and a minimal RFB server for the Computers view. The page's own files, `blob:` and `data:` pass through; every other address is refused as offline. The sample world is created fresh at each start and nothing is saved.
- The demo node stands in for a real node on every path the phone takes, so the client has one path (autobyteus-738). A Team's or an Org's member opens on its own stream (`/ws/agent/:agentRunId?root_kind=…&root_run_id=…`), which answers as the node's: connected, status, snapshot, then its live frames; a command on it is refused (`COMMAND_NOT_ON_MEMBER_STREAM`, commands go on the root's stream), and a wrong or partly named root is not found. Messages answers the paged participant-messages contract (newest first, `before`, `hasMore`). A change to how the phone opens or reads something needs the demo's answer in the same change; the iOS smoke opens a Team, another member of it and an Org in the demo.
- The answers are typed with the generated GraphQL types and the stream contracts. Every GraphQL operation compiled into the demo build has a handler or is listed in `demo/graphql/unreachable-operations.json` with its reason; the build's checks fail otherwise, so a new phone request needs its demo answer in the same change. The same rule also runs on the operations defined in the web source, without a build (`sourceOperations` in `scripts/mobile-build-checks.mjs`, applied by `scripts/__tests__/build-release/mobileBuildChecks.spec.ts` in the web suite; dependencies, build outputs, generated code, tests and `demo/` are not source), so a GraphQL change the demo does not cover fails in seconds and names the operation, before any release (autobyteus-584). The demo build's own check stays the authority, because it reads what is actually compiled. An operation only a desktop page sends is listed with its reason, such as `memory`; the list holds nothing that is answered or no longer defined.
- The phone shows the demo for what it is: the node button "Demo / Sample data" with the sparkles mark, a closable welcome card, and the demo sheet with **Leave demo** (`MobileRunList`, `MobileConnectionSheet`, `utils/remoteAccess/demoSession.ts`).
- The iOS app bundles the build as `DemoWeb/` and opens it in its own web view (`Demo/DemoWebViewController.swift`): served at `autobyteus-demo://app/`, with a content rule list that blocks every `http(s)` and `ws(s)` load and a new non-persistent data store on each open, so Leave demo or a cold launch forgets every change. The demo is never saved as a computer and never gets a node credential.
- Probes: `pnpm -C autobyteus-web test:e2e:mobile-demo` runs the demo build in Chrome at 440×956, 820×1180 and 1180×820 and fails on any finding, console error or external request.

## Revocation and Disable Semantics

- **Disable Phone Access** (the **Phone access** switch in the panel header): paired-device records remain in server data, but non-loopback mobile credentials are rejected while disabled, new pairing sessions cannot be created, and every shown code is discarded. Paired phones work again when it is turned back on.
- **Revoke one phone:** that device credential stops working for REST, GraphQL, WebSocket, and protected resource access.
- **Revoke all phones:** every active paired credential is marked revoked and each phone must pair again.
- **What the phone shows** after its credential check: a revoked or unknown credential removes the phone's stored session and shows the pairing screen. With Phone Access off the session is kept, the bar reads "Phone access off" and the list shows "<node> is reachable, but Phone access is off." with **Check**; once it is on again, **Check** loads the runs. A node that does not answer shows "Can't reach <node>." with **Check**, also right after a check that found Phone Access off. While Phone Access is off the connection sheet says "Not reachable".
- **Active vs revoked lists:** `GET /remote-access/devices` returns active paired-device summaries only; the desktop's **Connected phones** list shows each with its name, how it connects and when it was last seen, and **Revoke**. **Revoke all** sits apart from the main action and asks first. Revoked records are retained and exposed to local desktop management through `GET /remote-access/devices/revoked`; they appear only behind the collapsed, non-actionable **History (n)**. Dates and times there follow the app's language.
- Local desktop loopback access remains available for desktop management endpoints.

## Computers and the node desktop on the phone

A run's ⋮ menu offers **Computers** after Artifacts, Files, Messages and Activity, and before Settings, for every run on the paired node (autobyteus-996); not for a run on another node, whose computers are there. The screen (`MobileComputers.vue`, route `?screen=desktop`) lists what the desktop app's Computers tab shows (`useListedComputers`): the open run's temporary computers and the computers the user keeps (one that was stopped when first seen comes after the others), then **Node desktop** on a node that has one (a Docker node: `GET /rest/node-desktop` answers `{ available: true }`). Each row has the computer's name, its state (Running, Starting…, Stopping…, Stopped) and "Temporary" for an agent's. A tap on a running computer or on Node desktop opens the viewer; a stopped kept computer offers **Start** (the row shows its download while it starts, and why a Start was refused, as with four running), and once it runs a tap opens it. Creating, stopping, editing, deleting and closing computers, their access codes and Shared folders stay on the computer (node access model NAS-69, NAS-77).

- With nothing to list but the node desktop, ⋮ → Computers goes straight to it, and ← from it returns to the run. This is decided when the user arrives, from a list asked for since then, never for a list he is looking at.
- A `create_computer` card's **Open** button (named Open computer) opens that computer's viewer over the conversation; ← returns to it.
- The route names what is open (`computerId=` or `nodeDesktop=1`, `full=1` for full screen), so a reload keeps it. A computer that is not running gives the list instead, where its state shows; one that is removed while viewed keeps its viewer, under its name, and says so.
- The list is asked for while the screen is up and the page is in front (every 10 s, every 1.5 s while one starts).

The viewer (`MobileDesktopViewer.vue`) streams through the node's own server with the phone's credential (`/ws/computer-desktop`, `/ws/node-desktop`), as the desktop app's Computers tab does. It also shows a computer of an open application ([below](#an-applications-computer-on-the-phone)), and behaves the same for all three:

- It opens **View only** and fitted to the screen, in portrait or landscape. In View only nothing reaches the desktop: pinch zooms (up to 4×), a drag pans, a double tap switches between **Fit** (the whole desktop) and **Fill** (the picture, undistorted, covers the screen; drag to see the cropped part), and **Fit** in the bar returns to fit; in a desktop browser a trackpad pinch (Ctrl+wheel) zooms. A zoomed picture is never panned past its own edge. The desktop's size never changes.
- **Control** is a deliberate switch in the bar; the stream reconnects in Control and the zoom is kept. One finger acts on the desktop (tap = click, drag = drag, long press = right click). Two fingers are the picture's or the desktop's, decided once per gesture after about 12 px: while the whole picture is visible and the fingers do not spread they scroll the desktop, otherwise they zoom (1× to 4×) and move the picture. A two-finger gesture never clicks, and the next tap always arrives (`useControlTouchGestures`). While the keyboard is open the picture keeps its size in the room above it, and the last tapped place is kept in sight (`useKeyboardHeight`, `usePictureZoom`). **Keyboard** opens the phone's keyboard; typed text (including words a keyboard composes), Enter, Backspace and Tab reach the desktop. CJK input methods are not guaranteed. While the keyboard is open, touching the picture leaves it open, so a tap arrives where it is seen and typing goes on (noVNC's own taking of the focus is off while the keyboard's field has it). A keyboard put away, as by Android's Back, stays away until **Keyboard** is tapped again: once the keyboard takes no more room, the next touch on the picture moves the focus there. A keyboard switched to floating takes no room either; it goes on typing until such a touch (autobyteus-986). While connected in Control, Keyboard and Clipboard sit at the right end of the status row under the bar, after the status text, which shortens with an ellipsis; the bar keeps ←, the title, Fit, the Control / View only switch and full screen. They are there so the bar fits at every Text size on a 360 px phone (autobyteus-525, DEC-008).
- **Clipboard** (in Control, while connected; next to Keyboard) opens a sheet. **Paste to the desktop**: text put in its box and **Send to desktop** lands on the desktop's clipboard, to paste there. **Copy from the desktop**: the text last copied on the desktop is shown selectable, and **Copy** puts it on the phone's clipboard (through `navigator.clipboard` when present, else a copy command, which works in the Android WebView on `http://`); if that fails the sheet says "Long-press the text to copy it." Nothing is read or written without a tap, and View only has no Clipboard.
- **Full screen** hides the bars. In the Android app it also turns the phone to landscape (either side, by its sensor, even with auto-rotate off) and hides Android's status and navigation bars (a swipe from the edge shows them for a moment); leaving gives back the phone's own orientation and the bars. In a browser it uses the browser's full screen and asks for landscape where the browser allows it (Chrome on Android); a browser that refuses (for example after a reload, with no tap) keeps the in-page full screen, and Esc leaving the browser's full screen leaves the viewer's too. A small strip at the top edge has **Show controls**, which brings the bars back, in both modes; in Control it also has **Keyboard** and **Clipboard**, so typing and pasting work without leaving full screen. In View only one tap anywhere also brings the bars back (in Control a tap elsewhere is a desktop click). The system Back key leaves full screen first (`full=1` is its own history entry).
- The stream ends when the app goes to the background or the page is hidden, and reconnects in View only, with a fresh access check, when it is visible again.
- The node serves at most 4 desktop streams at once, and at most 2 per paired phone; another viewer sees "Too many viewers on this node right now" with Retry (close code 4429).
- Revoking the phone, or turning Phone Access off, ends its open desktop stream at once: the node closes every open socket of that phone with 4403 and the refusal code (autobyteus-437, node access model NAS-37), and the viewer shows "not allowed".

### An application's computer on the phone

An application's page lists and shows the computers its own agents created, on the phone as in Studio (autobyteus-986). The page's Take over opens the desktop viewer over the application in Control, and a tap on the page's picture opens it in View only, as **Maximize** of the SDK's computer viewer does (autobyteus-995; [the iframe contract](./application-bundle-iframe-contract.md#computer-viewer-request-and-update)). It is titled with the application's name and behaves as above: zoom, two fingers, keyboard, clipboard and full screen.

- `useMobileApplicationComputer` opens it only for the application on screen, with nothing over it, one at a time. It stands on its own route entry (`computer=1`) above the application: ←, Back, the page's own close, a page reload, the application's Stop and the node's restart end it, and the page shows its picture again in View only.
- A refused stream makes the phone check its credential: a removed phone goes to its pairing screen at once, viewer and all; with Phone Access off the viewer stays and says it is not allowed.
- One stream at a time: the page's picture closes while the viewer is open, and also while the page is hidden, and comes back in View only when it is visible again.
- The stream uses the page's own route (`/ws/application-pages/<applicationId>/<page pass>/computers/<computerId>/desktop`), so it reaches that application's computers only ([Node Access Model](../../autobyteus-server-ts/docs/design/node_access_model.md), NAS-71). The address holds the page pass and is never logged.
- A page built with an SDK without the messages that open the desktop viewer shows the picture in itself, as before.

## Live run streams on the phone

An open run on the phone (an agent run, a Team member or an Org member) keeps its live
stream through lost connections and the app's background:

- **The path to the node drops** (Wi-Fi to mobile data, a node restart): the phone keeps
  trying, at most 30 s apart, and never gives up while the page is shown. When it is back,
  it shows what it missed and then follows live.
- **The app is in the background or the screen is off:** the phone makes no attempt while
  the page is hidden. When the page is shown again, it reconnects at once and catches up.
  After 30 s or more hidden, it re-synchronizes a stream that still looks open.
- A message sent while the run is busy shows once, also on another phone or window that
  opens the run during that turn.

The same rules apply in the desktop window
(`agent_execution_architecture.md`, Live Run Stream Reconnection).

The phone's run screen also says when the node is gone, without the user doing anything
(autobyteus-738): the open agent's stream is lost and the first attempt to reconnect fails
too (about 1 s after the node stops), and the bar shows a red dot and "Not reachable". The
run's real status returns when the node binds the stream again. One loss that reconnects at
once, and the re-synchronization after the page was hidden, show nothing. A network loss
that the socket itself does not notice also shows nothing (there is no ping timeout). The
run list keeps its own check-based "Can't reach", and the desktop run views do not show
this.

A stream the node closes because it refuses the credential (4401, or 4403 with
`REMOTE_ACCESS_DEVICE_REVOKED`, `NODE_CREDENTIAL_REVOKED`, `NODE_CREDENTIAL_INVALID` or `PEER_UNPAIRED`;
`services/liveStreamLifecycle/credentialRefusalClose.ts`) is not reconnected, in every stream owner (agent, Team,
collaboration, Org, file explorer); closes for Phone Access off or a network refusal keep reconnecting, so the
streams resume when it changes back. When the phone's session ends (a check finds the credential refused, or
**Unpair**), `MobileRemoteAccessShell` closes every live stream the page holds (`closeAllLiveStreams`), so the page
sends nothing more to the node (autobyteus-435).

## Mobile Capability Gating

The mobile shell gates truly desktop-only or Electron-only features instead of exposing broken controls. Unsupported feature redirects use `/mobile/?unsupported=<feature>` and render a visible notice in both unpaired and paired states. Run Artifacts are mobile-supported when their normal run context is available. Browser remains unsupported in the current mobile shell because the existing Browser surface is Electron-owned through preload IPC and native WebContentsView projection.

The mobile Terminal is not a supported mobile feature; the node desktop is (above). The node itself refuses a phone everything that is not on the phone list (below). Permissions per phone and token and session hardening are tracked for Phase Two; Docker-node pairing is not a substitute for that future work.

The node enforces the phone's surface with one phone list (`autobyteus-server-ts/src/api/security/phone-permissions.ts`): the REST routes, WebSocket routes and GraphQL operations a phone's credential may use. Everything else is the owner's, also what is added later: an unlisted REST route or GraphQL operation is refused with `NODE_ROUTE_NOT_PERMITTED`, and an unlisted WebSocket route (the terminal, update notifications, the node's computer screens, GraphQL subscriptions) with close code 4403 and reason `PHONE_ACCESS_ROUTE_REFUSED` (HTTP 403 for a GraphQL upgrade). No refusal unpairs the phone. A phone also reads no file of AutoByteus itself. A new phone feature must add what it calls to the list (`autobyteus-server-ts/docs/features/remote_access.md`, Route Permissions).

The node accepts a request only when it is addressed to one of the node's names (DNS rebinding defence): IP addresses, `.local`, `.lan`, dotless and `*.ts.net` names, the host of `AUTOBYTEUS_SERVER_HOST`, and the address every paired phone and open pairing code uses pass with no setting, so phones need nothing. A desktop or peer node that reaches the node by any other public domain needs that name in the node setting `AUTOBYTEUS_ALLOWED_HOSTS`, or the node answers 403 `REMOTE_ACCESS_HOST_REFUSED` (see `autobyteus-server-ts/docs/features/remote_access.md`, Allowed Hosts).

The node also accepts browser requests only from allowed origins: the phone shell is served by the node itself (same origin, also through Tailscale Serve or a Host-preserving proxy) and passes. A gateway that rewrites `Host` without `X-Forwarded-Host` needs its phone URL's origin in the node setting `AUTOBYTEUS_ALLOWED_ORIGINS`; otherwise the node answers 403 `REMOTE_ACCESS_ORIGIN_REFUSED` (see `autobyteus-server-ts/docs/features/remote_access.md`, Allowed Origins).

Examples of mobile-unsupported surfaces include:

- desktop settings management;
- desktop update controls;
- local folder pickers that depend on Electron APIs;
- installing, updating, removing, stopping and link trust of applications (applications themselves open on the phone since autobyteus-781, with their computers since autobyteus-986);
- the desktop Browser tab, which depends on Electron Browser IPC/native surface projection.

Phone Access code paths must not call `window.electronAPI` or other Electron preload APIs.

## Build and Packaging

The mobile static app is generated separately from the desktop/electron shell:

```bash
pnpm -C autobyteus-web build:mobile-web
```

This runs Nuxt generation with:

- `AUTOBYTEUS_MOBILE_WEB_BUILD=true`
- `NUXT_APP_BASE_URL=/mobile/`
- no build-time backend URL

The generated mobile output is copied to `autobyteus-web/dist-mobile/public`. The Electron/server preparation scripts and server Docker image builds run this build and copy the output into the packaged server bundle as `mobile-web/`, which the backend serves under `/mobile`.

The native Android shell is built separately from `autobyteus-android/`:

```bash
ANDROID_HOME="$HOME/Library/Android/sdk" gradle -p autobyteus-android :app:assembleDebug
```

The Android shell loads the desktop-served `/mobile` URL in WebView. It does not bundle a separate copy of the AutoByteus mobile UI, run AutoByteus locally, or create a second pairing/credential protocol.

The native iOS shell is generated and built separately from `autobyteus-ios/`:

```bash
autobyteus-ios/scripts/generate-project.sh
xcodebuild \
  -project autobyteus-ios/AutoByteusMobile.xcodeproj \
  -scheme AutoByteusMobile \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  build
```

The iOS shell loads the desktop-served `/mobile` URL in `WKWebView` for a real node. It does not run AutoByteus locally or create a second pairing/credential protocol. It bundles one copy of the phone screens, the demo build, used only for the demo (below). The Xcode build fails while `autobyteus-ios/DemoWeb/` is missing; make it with:

```bash
autobyteus-ios/scripts/prepare-demo-web.sh --build   # builds the workspace packages, then build:mobile-web --demo, and copies it to DemoWeb/
autobyteus-ios/scripts/prepare-demo-web.sh           # copies an existing autobyteus-web/dist-mobile-demo/public
```

Both macOS jobs of `release-ios.yml` run `prepare-demo-web.sh --build` after `pnpm install` (DESIGN.md rule 12). `DemoWeb/` and `dist-mobile-demo/` are build output and are not committed.

When a change touches mobile web code used under `/mobile`, treat the mobile web bundle and native wrapper builds as separate freshness gates:

- rebuild `autobyteus-web/dist-mobile/public`;
- rebuild or refresh the desktop/server package that serves `mobile-web/`;
- verify the served `/mobile/index.html` hash matches the corrected `dist-mobile/public/index.html`;
- install the corrected Android APK or iOS app build when native shell behavior changed.

Installing a new native wrapper build does not update the desktop-served `/mobile` bundle. A stale packaged `mobile-web/` directory can keep serving old JavaScript to Android WebView or iOS `WKWebView` even when the native wrapper build is current.

## Troubleshooting

- **Phone cannot reach server** (the app says "Can't reach <node>"): the phone is not on the way the QR uses. Connect it to the same Wi-Fi or VPN as the computer, or turn on Tailscale on the phone, then scan again; also check OS firewall and private-network ACLs.
- **No tab is ready:** the panel found no address that reaches this node. Connect the computer to a Wi-Fi, VPN or Tailscale and press **Check again**, or enter the node's address under **Company address**. A Docker node published only on `127.0.0.1` must be published on the computer's network.
- **A typed company address is refused:** "This address doesn't reach <node>." means it answers with another node's ID or not at all; public HTTP and local-only hosts are refused by the node.
- **Android/iOS over Tailscale cannot reach server:** verify Tailscale is connected on the phone, the desktop is online and awake, the app is not excluded by Tailscale split tunneling, and the saved URL is the same stable URL used during pairing.
- **Native Scan QR does not open the bundled scanner:** rebuild and reinstall the current AutoByteus Android APK or iOS app, then verify the app has camera permission. Current AutoByteus native wrappers do not depend on an external QR scanner app.
- **Pairing says disabled:** turn **Phone access** on in the node's Phone Setup panel (**Show QR code** does it).
- **Pairing code invalid or expired:** press **New code** on the desktop. Codes are short-lived and single-use, and a code closed or replaced on the desktop is refused.
- **Mobile Files shows no files for an open run:** confirm the run's workspace root is registered on the paired node, then retry from Files. The mobile shell should show a workspace-unavailable state rather than silently browsing a different workspace.
- **A file link opens "could not be opened":** a node file must be an absolute path the node's user may read (no `..`); the node answers `NODE_FILE_PATH_INVALID`, `NODE_FILE_NOT_FOUND`, `NODE_FILE_IS_FOLDER` or `NODE_FILE_UNREADABLE` and never logs the path.
- **Mobile reference file does not open:** confirm the paired credential is still valid and the node can serve the message-owned `/rest/collaboration-messages/:rootKind/:rootRunId/messages/.../references/.../content` route (the phone's authorized fetch covers the `/rest/collaboration-messages/` prefix); reference files are not loaded through the Artifacts route.
- **The mobile run list shows `Error 500` or `localeCompare` after a mobile-web fix:** verify the desktop/server node is serving the freshly rebuilt `/mobile` bundle, not an older packaged `mobile-web/` copy.
- **Credential rejected after pairing:** check whether Phone Access was disabled or the device was revoked; pair again after re-enabling or revocation.
- **Docker node desktop window cannot reach backend:** confirm the Backend URL printed by `autobyteus-docker` is reachable from the desktop over a trusted LAN, VPN, tailnet, or equivalent private-network path. Do not expose the full backend directly to the public internet.
- **WebSocket blocked:** confirm the private network/proxy permits WebSocket traffic to the server port.
- **The Tailscale HTTPS name is not used:** it answers with another node's ID (for example another AutoByteus on the same computer took the Serve mapping) or does not answer; the Tailscale address is used meanwhile. Run the Advanced command for this node and press **Check again**.
- **Fresh Docker `/mobile` returns missing assets:** upgrade/recreate from a current server Docker image. Current public launcher, remote-server, and all-in-one image paths package `autobyteus-server-ts/mobile-web` during the image build.
- **Desktop-only screen on phone:** use the mobile shell link or supported mobile route; unsupported desktop features should render an explanatory mobile notice rather than a desktop shell.

The paired shell follows `/ws/user-action-requests` like the desktop. Each `USER_ACTION_REQUESTS` frame replaces
the bound node's list of `{ requestId, agentRunId, runIds }`. Rebinding clears the window's answers and marks.
For a delegated run on a peer, only its own chat determines whether the latest request is open; a pending user
message also closes it. No list hand or computer shortcut is supplied across nodes.

On the phone, tapping an ordinary tool card opens `MobileActivityDetail` over the mounted chat
(`screen=run&activityItem=<id>`). Back returns to the chat. A readable request shows the questions and
recommended answers, review or action, with Arguments initially folded.
Review links open in the browser. A loopback link opens only in the embedded desktop for its own node.
Elsewhere the form and details show the address as text and name the node where it opens.
