# Investigation Notes: autobyteus-996

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-996-phone-agent-computers`, branch `codex/autobyteus-996-phone-agent-computers`, base `origin/personal` `aae0b37b50`, target `personal`
- Authorities read: requirements-engineering.md, design-principles.md, reality-check.md, DESIGN.md
- Method: read in the code; nothing was run or tried on a phone yet

| Finding | Source |
| --- | --- |
| The phone's Computers entry shows only when the node has its own desktop and the run is on that node, and opens one viewer on that desktop | `autobyteus-web/components/mobile/runScreen/MobileRunTargetView.vue`, `MobilePairedShell.vue` |
| The desktop's tab lists the open run's temporary computers and the kept ones | `components/workspace/tools/ComputersPanel.vue` |
| The phone's viewer already takes any screen address and a title; the stream client already knows a computer by its ID | `components/mobile/views/MobileDesktopViewer.vue`, `utils/desktopStreamClient.ts` |
| Phones are refused because the routes are not on the phone list | `autobyteus-server-ts/src/api/security/phone-permissions.ts`; NAS-68, NAS-69 |
| The computer list names every computer of the node, its conversation, folders and node address; what a phone gets of it is for the design | `src/computers/computer-views.ts` |
| An agent run outside an application may use every kept computer; a phone may start such a run | `computer-manager.ts` `listUsable`; `PHONE_MUTATIONS.prepareAgentRun` |
| 30 minutes without use: temporary removed, kept stopped. Control input is use, watching is not | `computer-settings.ts`, `computer-manager.ts` `removeIdle` |
| Stop closes the browser first, so a kept computer's login survives | autobyteus-910 DEC-017 |
| Open computer is hidden on the phone | `components/conversation/ToolCallIndicator.vue` |
| 4404 means unknown, not ready and removed alike | `src/api/websocket/computer-desktop-closes.ts` |
| Agents are told to send the user to Open computer or the Computers tab for a login; the text is in the Computer Engine's own package | `autobyteus-computers` skill |

## Architecture

| Finding | Source |
| --- | --- |
| The gate closes a revoked phone's open sockets, whatever the route | `src/api/security/node-access-gate.ts:53` |
| One viewer count for all streams, 2 per phone | `src/desktop-streams/desktop-viewers.ts` |
| `/ws/computer-desktop` already accepts the `access_token` a phone sends | `src/api/websocket/computer-desktop.ts`, `parseComputerDesktopStreamQuery` |
| `startKept` works on kept computers only; `accessCode` has its own route | `computer-manager.ts`, `src/api/rest/computers.ts` |
| The panel decides which computers show, their order and when to ask again | `ComputersPanel.vue`, `items`, `firstRank`, `settledComputerCalls` |
| The desktop tab shows a note for a run on another node | `RightSideTabs.vue:33-36, 137-140` |
| Open for a stopped computer: the panel shows its stopped tile, not a stream | `ComputersPanel.vue`, `takeFocusRequest` |
| After the host's viewer closes, the page's picture reopens and gets 4404 | `hosted-computer-screen.ts` `showHosted`; `computer-screen-session.ts` `END_REASON_BY_CLOSE_CODE` |
| A temporary computer goes `starting → ready → removing` | `computer-temporary.ts`, `claimRemoval` |
| Test stack with stand-in computers and a screen for the phone | `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs` |

| `managedComputersStore.status` is `loading` only until its first answer ever; `observe()` asks at once, and a superseded answer is dropped | `managedComputersStore.ts:40, 83-120` |
| Nothing is polled on the phone while its page is hidden | `MobilePairedShell.vue`, `pageVisible`; `useMobileAccounts.ts` |
| The page hears only that the host's viewer closed, also when it never opened | `useMobileApplicationComputer.ts`, `handle`; `host-computer-viewer.ts` |
| SR-004's rules hold in 13 cases of the tables and 4 of the SDK rule; 52 existing tests of the navigation, the store and the panel stay green | Run 2026-12-29 at `aae0b37b50` in a throwaway clone (deleted): `evidence/design-walk/design-walk.spec.ts.txt`, `prototype.diff.txt`; the SDK cases are `evidence/architecture-review/sdk-rule.spec.ts.txt` |

Supplements: `evidence/phone-computers.png` (the approved drawing; its button now reads "Open"). Not run: a phone against the three routes (design R-003).
