# Investigation Notes

## Investigation Meta

- Package identifier: autobyteus-1029. Repository mode: `Git`
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1029-sdk-parts-language`, `codex/autobyteus-1029-sdk-parts-language`
- Base: `origin/personal` at `9e637a8631` (still its head on 2026-12-29). Finalization target: `origin/personal`
- Bootstrap result: done; no blocker
- Current solution revision ID: `SR-002`
- Authorities read (2026-12-29): `references/requirements-engineering.md`, `references/design-principles.md`, `DESIGN.md`
- Investigation status: complete

## Initial Request And Clarifications

Project Task autobyteus-1029, from FU-001 of autobyteus-1003. Comment: the user agreed to have it before the next application SDK release.

## Source Log

All read on 2026-12-29; paths without a package are in `autobyteus-application-frontend-sdk/src/`.

| Source | Finding |
| --- | --- |
| `application-language.ts` | `ApplicationLanguage { current(), onChange() }`; `current()` still answers after `dispose()` |
| `application-startup/application-startup-coordinator.ts` | `createLanguage()` runs in the same step as the first drawing, before the browser can paint. The language is disposed and dropped before the failure screen is drawn |
| `application-startup/default-application-startup-screen.ts` | `readCopy`: four states, English |
| `application-voice-input.ts`, `host-computer-viewer.ts` | What startup gives a part travels beside the client (`offer…` / `…Of`, a `WeakMap`), so the client's public shape stays |
| `agent-chat/agent-chat-view.ts` | Two kinds of text. Drawn at each `draw`: items, work line, status, size button, launcher. Set once at creation: panel name, header name and initials, Close, "Latest", placeholder, box name |
| 〃 `draw`, `setSubtitle` | A redraw in place exists: `setSubtitle` calls `draw(state, false)`, which keeps the scroll position, the focused control and the box |
| `agent-chat/agent-chat-model.ts` | Words are stored in the items when they arrive: step labels, error title and reason, notice labels, "Writing…" |
| `agent-chat/agent-chat-switch.ts` | Refusals are stored as finished text in the card and the header's picker. `localTime` uses the browser's locale |
| `agent-chat/conversation-actions.ts` | `WORKING` becomes the English reason "The agent is working." |
| `agent-chat/{switch-controls,model-picker,agent-chat-voice}.ts` | One English table `T`, level names, dictation texts as module constants |
| `application-agent-conversation-client.ts:39`, `application-agent-connection.ts:77, 131, 158, 194, 214, 222, 233`, `create-application-backend-mount-transport.ts:310, 323` | When the node cannot be reached or a message cannot leave, the SDK writes the English reason itself (AR-001) |
| `autobyteus-server-ts/…/application-agent-communication-session.ts:297`, `application-agent-communication-models.ts:14` | The node sends the same codes, `INPUT_REJECTED` also with its own reason. A code does not say who wrote the sentence |
| `computer-viewer/computer-viewer.ts` | `draw()` sets most texts at each change; "Try again" and the viewer's name are set once |
| `computer-screen` entry | No texts of its own |
| `autobyteus-web/localization/messages/zh-CN/{turnFailure,voiceInput,settings,workspace,chat,runSettings}.ts` | Chinese for the failed-turn card, the picker, dictation, "View only", computer removed, on/off/default |
| `autobyteus-web/localization/runtime/systemLocaleResolver.ts` | Tag rule: `zh`, `zh-CN`, `zh-SG`, `zh-Hans*` → Chinese; Traditional tags → English |
| `autobyteus-web/components/applications/fullMode/ApplicationFullModeHost.vue` | A page left for Settings is invisible and inert, not removed: it keeps its layout, so the reading position can be kept then too |
| `autobyteus-server-ts/…/application-agent-conversation-mapper.ts` (`toNotice`), `autobyteus-application-sdk-contracts/src/application-agent-communication.ts:196` | A notice reaches the page as `notice` and a finished English `text` that the node wrote when the switch happened (`runtime-switch-recorder.ts`, `markerText`). AutoByteus's own chat shows that stored sentence too; it words only the usage-limit notice from facts (`SystemTaskNotificationSegment.vue`, `runtimeSwitchNotice.ts`) → FU-001 |
| Applications that use the chat | They mount it once and pass name, launcher name, placeholder, empty title and suggestions |
| `tests/application-agent-conversations.test.mjs` | Tests the model directly: `AgentChatModel`, `historyToItems`, `defaultErrorDescription` |
| Open worktrees | Only autobyteus-930 touches this package (`agent-chat-styles.ts`), no shared file |

## Runtime, Probe, Or Reproduction Findings

`Intl.DateTimeFormat` in Node 22: `zh-CN` gives "12:26", "12月19日 12:26", "12月19日"; `en` gives "12:26 PM".

Architecture review ran today's chat in Chrome (`evidence/architecture-review-round-1.txt`): the SDK's own sentences appear as load error, in the picker and for a refused send; and with the same `scrollTop` after a change of the words above, the first visible entry moves by up to 280 px (wide page) and 302 px (320 px), with ordinary short words 0 to 2 px.

- Not run: a prototype. That a redraw keeps the focus and the box is read from `draw`.

## Persisted Data And State Facts

Nothing is stored.

## Product Design Request Context

`Not stated`. Wording only.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns, And Risks

None open.
