# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-002`; requirements approved by the Solution Designer within the direction, user informed (requirements-doc.md)
- Supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-29): `references/design-principles.md`, `DESIGN.md`
- Conflicts between principles: none

Paths without a package are in `autobyteus-application-frontend-sdk/src/`.

## Current-State Read

The three parts write English text themselves. The computer viewer sets nearly all of it in one `draw()`. The chat has three kinds: text drawn at each `draw`; text set once when the panel is created; and text stored in the conversation's items and in the switching state when something arrives (step labels, error titles, notice labels, refusals). Only the first kind can change with a redraw. A fourth kind comes from other files of the SDK: when the node cannot be reached, the SDK's own clients write an English sentence, and the chat shows it as the reason. The page's language exists since autobyteus-1003 as `{ current(), onChange() }`, given to the application at startup; the parts do not get it. What startup gives a part already travels beside the client (`offerVoiceInput` / `voiceInputOf`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`: one package; the agent chat's eight files, the viewer, the startup screen, the failures of three client files, documents, tests.
- Architectural risk: `High`: new public members of the published SDK, and the chat's model changes what it keeps (facts in place of words), which touches every state of a part all applications with an agent use.
- Escalation trigger: a need to change the conversation contract, the server or AutoByteus's web.

## Architecture Investigation Evidence

In `investigation-notes.md`, Source Log. What each supports:

| Source | Decision Supported |
| --- | --- |
| `application-voice-input.ts` `offerVoiceInput` / `voiceInputOf` | The parts find the language beside the client; applications change no call |
| `agent-chat-view.ts` `setSubtitle` → `draw(state, false)` | A switch is a redraw in place, not a new panel |
| `agent-chat-model.ts`, `agent-chat-switch.ts`: stored words | Store facts, choose words when drawing |
| `application-startup-coordinator.ts`: language dropped before the failure screen | Draw the failure first, then drop it |
| `ApplicationFullModeHost.vue`: hidden pages keep their layout | A switch in Settings can keep the reading position |
| `evidence/architecture-review-round-1.txt`, 2 | The SDK's own error sentences reach the chat: they need a sign and words |
| 〃, 3 and 4: the same `scrollTop` moves the text by up to 302 px | Hold the first visible entry, not the offset |
| `autobyteus-server-ts/…/application-agent-communication-session.ts:297`: the node sends `INPUT_REJECTED` with its own reason | An error's code does not say who wrote the sentence |

## Intended Change

Each part has its words in one table per language and chooses the table whenever it draws. The language comes from the application if it gives one, else from startup, else from the browser. At a switch the part draws again in place.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007; the files in the mapping below.
- Derived consumers: `N/A`; nothing stored or sent changes.
- Deliberately left alone: `agent-chat-styles.ts` (autobyteus-930 is changing it); the `computer-screen` entry, which has no texts; the contracts package, the server and AutoByteus's web source; the samples and the starter template; `DESIGN.md`, `TESTING.md`, `RELEASE.md`; SDK version numbers and the version table.
- Follow-ups: FU-001.

## Terminology

- **Shown language**: the one of a part's languages, `en` or `zh-CN`, that it shows for the page's language tag.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001, UC-002, UC-007 | New | `mount…` → English literals | startup → `offerLanguage(client)` → `mount…` → `languageFor(client, options.language)` → shown language → table → draw | DS-001 |
| UC-003 | New | `render` → `readCopy(state)` | `render(…, language)` → table | DS-001 |
| UC-004 | New | — | language `onChange` → part → same draw, other table | DS-002 |
| UC-005 | New | — | `options.language` in place of the client's | DS-001, DS-002 |
| UC-006 | New | `setSubtitle` only | `chat.setTexts(…)` → fixed texts and draw | DS-002 |
| UC-008 | Passing through | English | The `en` table holds today's words | DS-001 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`: the chat keeps finished words where it should keep facts, so they cannot be worded again.
- Structural triggers: one owner per fact: the sentence "The application agent connection transport failed." is written six times in two client files; the failures get one list. Also the agent chat's English is spread over seven files (`T`, two dictation tables, literals); it goes into one table. Shared structure: the tag rule and the date locale are needed by two parts and go into one file.
- Deliberate deviations: `None`. Root cause classification: `Shared Structure Looseness`.
- Refactor needed now: `Yes`, within the agent chat: items, step and refusal keep facts (below).
- Residual risk: a text missed in a rare state; AC-001's test reads the texts of every state, and makes the SDK's own failures with its real clients.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Nothing is stored or sent. What applications see grows by this:

```ts
// both AgentChatOptions and ComputerViewerOptions
/** The language to show. Default: the language of the client's page. */
language?: ApplicationLanguage;      // { current(): string; onChange(listener): () => void }, exported since 1003

// AgentChatHandle
/** Changes the application's own texts in place. A key not given stays; `undefined` brings the chat's own word back. */
setTexts(texts: AgentChatTexts): void;

export type AgentChatTexts = Partial<Pick<AgentChatOptions,
  "agentName" | "placeholder" | "launcherLabel" | "emptyTitle" | "emptyText" | "suggestions">>;
```

`agentName: undefined` is ignored, since the chat has no name of its own for the agent. The subtitle stays with `setSubtitle`. `describeStep` and `describeError` keep their signatures and are called whenever the chat draws. For a failure the SDK words itself, `describeError` gets that sentence in the shown language as its `message`, since applications show it as the reason. A refused stop never goes to it: its title is the chat's own, as today.

An application that follows AutoByteus, with its own texts:

```ts
language.onChange((tag) => { texts = textsFor(tag); chat.setTexts({ placeholder: texts.placeholder }) })
```

One that shows English only: `mountAgentChat({ …, language: { current: () => "en", onChange: () => () => {} } })`.

### Data Contract Validation

| UC ID | Flow Step | Reads | Served? |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-007 | First drawing | `current()` | Yes |
| UC-004 | Switch | `onChange` | Yes |
| UC-005 | Own setting, or fixed | `options.language` | Yes |
| UC-006 | Own texts on a switch | `setTexts`, `describeStep`, `describeError` | Yes |

## Persisted Data / State Transition Decision

- `Not Affected`.

## Data-Flow Spine Inventory

| Spine | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 to UC-003, UC-005, UC-007, UC-008 | - | The page starts | A part shows its words | Each part: `mountAgentChat`, `mountComputerViewer`, `startApplicationWithDependencies` |
| DS-002 | Primary | UC-004 to UC-006 | - | A switch, or `setTexts` | The same part shows other words | `mountAgentChat`, `mountComputerViewer` |

## Primary Execution Spine(s)

- DS-001: `startApplicationWithDependencies → offerLanguage(client) → onBootstrapped → mount… → languageFor(client, options.language) → shownLanguageOf(tag) → the part's table → draw`
- DS-002 (switch): `language source → the part's listener → view.drawTexts → fixed texts, dictation, draw`
- DS-002 (own texts): `application → handle.setTexts → view.setTexts → view.drawTexts`

## Spine Narratives (Mandatory)

- **DS-001.** The coordinator puts the page's language beside the client, as it does with dictation. A part takes the application's own language if given, else the client's, else the browser's (a client that is not from startup). It never keeps words: at each drawing it asks for the current tag, turns it into `en` or `zh-CN` and reads its table. The startup screen gets the tag with each state. The first state is drawn before a provider exists, so it takes the browser's; the next state replaces it before the browser paints.
- **DS-002.** A part listens from mount to dispose. The chat's listener sets the texts that are otherwise set once, redraws dictation, and draws the current state. Items hold facts, so steps, errors, notices and refusals come out in the new language; the application's `describeStep` and `describeError` are asked again. Nothing is created anew, so the box, the open picker, the dictation, the viewer's screen and connection stay. The chat stays at its end when it was there. Otherwise the first visible entry stays where it is: texts above it can now take more or fewer lines, so the same `scrollTop` would show another place.

## Ownership Map

```text
application-language.ts (existing, modified)
- After: also holds which language belongs to which client (WeakMap) and decides a part's source: own, client's, browser's
- Does not own: which languages a part has

shown-language.ts (planned)
- Decides: the shown language for a tag; the locale of dates and times
- Does not own: words

sdk-failure.ts (planned)
- Holds: the failures the SDK words itself, their English sentences, and which error is one (WeakMap)
- Does not own: other languages; what the node sends

mountAgentChat (agent-chat/agent-chat.ts; existing, modified)
- After: also listens to the language for the panel's life; binds describeStep / describeError of the current conversation; gives the default title and reason from the table
- Does not own: the words themselves, items

AgentChatModel (agent-chat/agent-chat-model.ts; existing, modified)
- Now: items with finished words. After: items with facts; a reason is what was sent, or one of the SDK's failures
- Does not own: words

createAgentChatView, createSwitching, drawPicker, createAgentChatVoice (existing, modified)
- After: take their words from the table when they draw; the view also holds the application's own texts

agent-chat/agent-chat-texts.ts, computer-viewer/computer-viewer-texts.ts, application-startup/startup-screen-texts.ts (planned)
- Hold: a part's words in each language

mountComputerViewer, renderDefaultApplicationStartupScreen, startApplicationWithDependencies (existing, modified)
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| `shownLanguageOf`, `dateLocaleOf` | DS-001, DS-002 | The parts | The tag rule; the date locale |
| Text tables | 〃 | The parts | Words |
| `sdk-failure.ts` | DS-001 | The clients, the chat | Tell the SDK's own failure from a sent reason |

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Found | Decision |
| --- | --- | --- | --- |
| A part finds what startup gave | SDK `offer…`, `…Of` | Voice input, host viewer | Same way |
| Tag → language | `git grep -i "zh-hans"` | Web `systemLocaleResolver.ts` | New small function: the web is not a dependency of the published SDK |
| Chinese words | Web `localization/messages/zh-CN` | Card, picker, dictation, viewer | Copy the wording |
| Tell who wrote an error's sentence | `ApplicationAgentConversationError.code`, `ApplicationAgentConnectionError.code` | `code: null` and `INPUT_REJECTED` also come with the node's own reasons | New: a mark beside the error, as the services beside the client; the errors' public shape stays |
| A translation library | — | — | None: three typed tables are enough |

## Main Domain Subject Naming Check

`ShownLanguage` beside the glossary's "Shown name" and "Language". The public type `AgentChatTexts` is the application's texts; the internal table's type is `AgentChatWords`, so the two are not mixed up.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | The page's language now | `application-language.ts` source; a part | One owner | A part asks at each drawing and keeps no copy | — |
| 1 | Tag → `en` / `zh-CN` | Web `systemLocaleResolver`; `shown-language.ts` | Separate owners | AutoByteus chooses among its languages, the SDK among its parts' ones; a language added to one does not add it to the other | — |
| 1 | English words of the chat | `T`, `BUTTON_NAMES`, `STATUS_TEXTS`, `SLOW_NOTE`, literals in `agent-chat.ts`, `-view`, `-model`, `conversation-actions.ts`, `model-picker.ts` | One owner | `agent-chat-texts.ts` | The others go |
| 1 | The English sentence of an SDK failure | `application-agent-conversation-client.ts:39`, `application-agent-connection.ts` (seven places), `create-application-backend-mount-transport.ts:312, 325` | One owner | `sdk-failure.ts`; the errors' `message` and the chat's `en` table both read it | The literals go |
| 1 | The outcomes of Continue and Switch | `keyof typeof T.refusal` in `agent-chat-switch.ts`; `conversation-actions.ts` makes them | One owner | `conversation-actions.ts` lists them; the table has to cover the list | `Outcome` moves |
| 1 | The failed-turn card's words | Web `turnFailure.ts`; `agent-chat-texts.ts` | Separate owners | Separately shipped, as today's comment in `switch-controls.ts` says | The comment moves along |
| 1 | The application's own texts | `AgentChatOptions` at mount; view | One owner | The view holds them from mount on; the options only start it | — |

## Ownership Boundaries

Applications give a language and their own texts through options and handle. `offerLanguage`, `languageFor` and the tables are internal: they are not exported from any entry. The language source belongs to the startup handle; a part only stops its own listening.

## Dependency Rules

| From | To | Rule |
| --- | --- | --- |
| `application-startup/*` | `application-language.ts`, `shown-language.ts` | Allowed |
| `agent-chat/agent-chat.ts`, `computer-viewer/computer-viewer.ts` | `application-language.ts` | Allowed, as `voiceInputOf` |
| Files that draw | their part's texts file, `shown-language.ts` | Allowed |
| `agent-chat/agent-chat.ts` | `agent-chat-texts.ts`, `shown-language.ts` | Allowed: default title and reason of an error |
| Texts files | `shown-language.ts` (type) | Allowed |
| `agent-chat/agent-chat-texts.ts` | `sdk-failure.ts`; `conversation-actions.ts`, `agent-chat-model.ts` (types) | Allowed |
| `application-agent-conversation-client.ts`, `application-agent-connection.ts`, `create-application-backend-mount-transport.ts` | `sdk-failure.ts` | Allowed |
| `agent-chat/agent-chat-model.ts` | `sdk-failure.ts` | Allowed: `chatReasonOf` |
| `agent-chat/conversation-actions.ts`, `agent-chat-switch.ts`, `model-picker.ts` | `agent-chat-model.ts` | Allowed |
| `agent-chat/agent-chat-switch.ts` | `conversation-actions.ts` (type `Outcome`) | Allowed; today's reverse edge goes |
| `sdk-failure.ts` | anything | Forbidden |
| `agent-chat/agent-chat-model.ts`, `conversation-actions.ts` | a texts file | Forbidden: facts only |
| `index.ts` | `agent-chat/`, `computer-viewer/` | Forbidden (exists) |

Collaborators: the drawing files get `shown: () => ShownLanguage` as an argument; no module keeps a current language. The mark of a failure is set where the error is made; an error without it is a sent one. The `WeakMap` of the language is the third of its kind and has the same conditions: set before `onBootstrapped`; a missing one means the browser's language, which is right for a client not from startup.

## Interface Boundary Mapping

| Interface | Subject | Responsibility |
| --- | --- | --- |
| `AgentChatOptions.language`, `ComputerViewerOptions.language` (public) | The part's language | Optional; stands in for the client's |
| `AgentChatHandle.setTexts(texts)` (public) | The application's texts in the chat | Merge, then draw |
| `offerLanguage(client, language)`; `languageFor(client, own?)` (internal) | The client's language | Own, else the client's, else the browser's |
| `shownLanguageOf(tag): ShownLanguage` (internal) | A part's language | Without regard to case: `zh`, `zh-CN`, `zh-SG`, `zh-Hans`, `zh-Hans-*` → `zh-CN`; all others → `en` |
| `dateLocaleOf(shown): string` (internal) | Dates and times | The browser's own locale when the part before its hyphen is that of the shown language (`en-GB` with `en`), else the shown language. Not by `shownLanguageOf`: it would count `fr` as English |
| `sdkFailure(error, kind)`, `sdkFailureOf(error)` (internal) | One error | Marks it, and reads the mark; `null` for any other |
| `chatReasonOf(error): ChatReason` (internal, `agent-chat-model.ts`) | A reason in the chat | The mark, else the error's message |

## Subsystem / Capability-Area Allocation

Frontend SDK only: startup, agent chat, computer viewer.

## Reusable Owned Structures Check

| Structure | File | Must Not Become |
| --- | --- | --- |
| `ShownLanguage`, the two functions | `shown-language.ts` | A translation library, or a public API |

What the chat keeps after the change:

```ts
type ActivityStep = { id: string; toolName: string; arguments: Record<string, unknown> | null; state: … };
{ kind: "notice"; notice: ApplicationAgentConversationNotice; text: string }          // text: the node's sentence
{ kind: "error"; error: { reason: ChatReason; during: "send" | "turn" | "stop" }; retry: string | null; failure?: TurnFailure }
currentStep(): ActivityStep | "writing" | null
CardState.refusal, layer.refusal: Outcome | null                                    // was: finished text
loadError, PickerState.error: ChatReason | null                                     // was: finished text

// sdk-failure.ts
type SdkFailure = "service_unavailable" | "connection_failed" | "connection_invalid" | "input_not_sent";
// agent-chat-model.ts
type ChatReason = { sent: string } | { failure: SdkFailure };
// conversation-actions.ts: its own list; the table's `refusal` is typed Record<Refusal, string>
type Refusal = "already_continued" | "not_continuable" | "already_switched" | "agent_working" | "switched_not_continued" | "not_accepted";
type Outcome = { outcome: "accepted" | Refusal } | { outcome: "switch_refused"; reason: ChatReason };
```

**The SDK's own failures.** The three client files mark these errors where they make them. Their `message`, class and `code` stay as they are.

| Failure | Made at | Shown as |
| --- | --- | --- |
| `service_unavailable` | `unavailable()` in the conversation client | Load error, picker, refused send, refused stop, refused switch |
| `connection_failed` | Each `TRANSPORT_FAILED` the SDK makes: connection, mount transport | Refused send |
| `connection_invalid` | `failProtocol` | Refused send |
| `input_not_sent` | Each `INPUT_REJECTED` the SDK makes, such as a message over 1 MB | Refused send |

An error made from the node's frame or answer is not marked, whatever its code. Not marked either: `CONNECTION_ABORTED`, which only the chat's own closing makes and never shows; and the errors of `client.backend`, which an application's own `send`, `stop` or `continueTurn` gets from its own call: `describeError` words those.

`agent_working` keeps the picker open, as `switch_refused` does, and its English sentence stays "Couldn’t switch: The agent is working. Nothing changed." The model needs only `presentUserMessage` from the application: a pending message is matched by that text, so it stays decided when the item is made.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `shown-language.ts` | Add | `ShownLanguage`, `shownLanguageOf`, `dateLocaleOf` |
| `sdk-failure.ts` | Add | `SdkFailure`, the English sentences, `sdkFailure`, `sdkFailureOf` |
| `application-agent-conversation-client.ts`, `application-agent-connection.ts`, `create-application-backend-mount-transport.ts` | Modify | Make their own failures through `sdk-failure.ts` |
| `application-language.ts` | Modify | `offerLanguage`, `languageFor` |
| `application-startup/application-startup-coordinator.ts` | Modify | Offers the language beside the client; gives the tag to each `render`; draws the failure before it drops the language |
| `application-startup/startup-screen-texts.ts` | Add | The screen's words |
| `application-startup/default-application-startup-screen.ts` | Modify | Takes `language`; `readCopy`'s words go |
| `agent-chat/agent-chat-texts.ts` | Add | The chat's words, with today's `T` and dictation texts |
| `agent-chat/agent-chat.ts` | Modify | `language`, `setTexts`; listens and stops at dispose; default `describeError` from the table |
| `agent-chat/agent-chat-view.ts` | Modify | `drawTexts()` for the texts set once today, holding the first visible entry; `setTexts`; the rest from the table; dates |
| `agent-chat/agent-chat-model.ts` | Modify | Facts (above); `ChatReason`, `chatReasonOf`; `defaultErrorDescription` goes |
| `agent-chat/agent-chat-switch.ts`, `model-picker.ts` | Modify | Words from the table; refusal as outcome; `localTime` with `dateLocaleOf` |
| `agent-chat/switch-controls.ts` | Modify | `T` goes; icons and small elements stay |
| `agent-chat/agent-chat-voice.ts` | Modify | Words from the table; its `draw` can be called |
| `agent-chat/conversation-actions.ts` | Modify | Has `Refusal` and `Outcome`; `WORKING` → `agent_working`; comment of `describeStep` / `describeError`: called at each drawing, in the language of that moment |
| `agent-chat/index.ts` | Modify | Export the type `AgentChatTexts` |
| `computer-viewer/computer-viewer-texts.ts` | Add | The viewer's words |
| `computer-viewer/computer-viewer.ts` | Modify | `language`; all words in `draw()`, also "Try again" and the viewer's name; listens and stops at dispose |
| `agent-chat/agent-chat-styles.ts`, `computer-viewer/{index,computer-viewer-styles}.ts`, `index.ts` | Keep | |
| `tests/agent-chat-controller.test.mjs`, `agent-chat-voice.test.mjs`, `application-agent-conversations.test.mjs`, `application-startup.test.mjs`, `application-startup.type-test.ts`, `agent-chat-fake-dom.mjs` | Modify | AC-003, AC-006 to AC-009; the model's new shape |
| `tests/shown-language.test.mjs`, `tests/agent-chat-language.test.mjs` (named in the `test` script of `package.json`) | Add | The tag rule and dates (`fr` too); every state read in Chinese, the SDK's failures made by its real clients (AC-001) |
| `autobyteus-web/tests/e2e/app-pages/` | Modify or Add | Browser checks (Guidance) |
| `docs/custom-application-development.md` | Modify | "Your page in the user's language": the bullet "What stays separate" loses the three parts; a new bullet with what they do, `language` and `setTexts`, and that a page in one language should give that language; that the chat asks `describeStep` and `describeError` again at each drawing, and an application whose only own words they are calls `setTexts({})` after a switch, as its listener may run after the chat's; that a line added with `addNote` keeps its words; that errors of its own backend calls are the application's to word. "The chat panel" and the viewer's bullet point to it |
| `autobyteus-application-frontend-sdk/README.md`, `GLOSSARY.md` | Modify | One sentence at the two entries; the term **Shown language** |

Folder boundary check: clear; each texts file lies with its part.

## The Words

English stays exactly as it is. Chinese marked † is AutoByteus's own.

**Startup screen:** AutoByteus 应用 · 正在查找应用宿主 / 正在为此应用页面选择启动方式。 · 正在准备应用 / 正在等待宿主完成运行准备。 · 正在启动应用 / 运行环境已就绪，正在启动应用界面。 · 应用启动失败 / 应用未能完成启动。

**Computer viewer:** 智能体的电脑 · 你正在控制 · 仅查看† · 交还 · 接管 · 最大化 · 还原 · 还原（Esc） · 正在连接…† · 这台电脑已被移除† · 无法显示这台电脑 · 打开的屏幕过多，请先关闭一个。 · 重试†

**Agent chat**

| English | Chinese |
| --- | --- |
| Chat with the agent · Agent working… · , new reply | 与智能体对话 · 智能体正在工作… · ，有新回复 |
| Chat with {name} · Close the chat · Latest | 与 {name} 对话 · 关闭对话 · 最新消息 |
| Make the chat smaller / taller · Show the chat | 缩小对话 / 放大对话 · 显示对话 |
| Message the agent · Message {name} · Send · Stop | 给智能体发消息 · 给 {name} 发消息 · 发送 · 停止 |
| Ask {name} | 向 {name} 提问 |
| Loading the conversation… · Loading earlier messages… · The conversation couldn't be loaded | 正在加载对话… · 正在加载更早的消息… · 无法加载对话 |
| Sent while the agent works. It reads this next. | 智能体工作时发送，它接下来会读取。 |
| {n} step(s) · Stopped. What the agent found so far is kept. | {n} 个步骤 · 已停止。智能体目前的结果已保留。 |
| Working · Working… · Working: {step} · Writing… | 工作中 · 正在工作… · 正在工作：{step} · 正在撰写… |
| Today · Yesterday | 今天 · 昨天† |
| The agent couldn't start / finish / be stopped · Try again | 智能体无法启动 / 智能体未能完成 / 无法停止智能体 · 重试† |
| Agent runtime changed · Continued after an error | 智能体运行时已更换† · 出错后继续† |
| Failed-turn card, refusals, picker (`T`) | `turnFailure.ts`† for all it has; 当前 · 模型 · 思考† · 此模型不支持† · 切换模型† · 切换 |
| This AutoByteus has no conversation service, or it could not be reached. | 此 AutoByteus 没有对话服务，或无法连接。 |
| The application agent connection transport failed. | 与智能体的连接失败。 |
| The application agent connection protocol was invalid. | 与智能体的连接无效。 |
| Application agent input was rejected. | 消息未能发送给智能体。 |
| Couldn’t switch: The agent is working. Nothing changed. | 无法切换：智能体正在工作。未做任何更改。 |
| Default · On · Off | 默认† · 开† · 关† (named levels such as "High" stay as the model gives them, as in AutoByteus) |
| Model: {model}, {runtime}. Switch model | 模型：{model}，{runtime}。切换模型 |
| Dictation: names, phases, slow note | 开始语音输入† · 正在启动麦克风…† · 停止录音† · 正在转写…† · 正在录音…完成后点击停止。† · 正在转录语音输入…† · 仍在转写。停用一段时间后的第一段录音最多可能需要 30 秒。† |

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks: `None`. The browser's language is the value for a page nobody told anything.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `T` in `switch-controls.ts`; `BUTTON_NAMES`, `STATUS_TEXTS`, `SLOW_NOTE` in `agent-chat-voice.ts` | One table | `agent-chat-texts.ts` |
| `defaultErrorDescription`; `describeStep`, `describeError` in the model's presenters | Words are chosen when drawing | `agent-chat.ts` |
| Copy in `readCopy`; texts in `ENDS` | 〃 | The two texts files |
| The failures' sentences in the three client files | One list | `sdk-failure.ts` |
| `Outcome` in `agent-chat-switch.ts` | A fact, not typed by words | `conversation-actions.ts` |

No dead code found in the touched files.

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision |
| --- | --- | --- |
| English until an application asks for its language | An English-only page keeps English chat controls after a rebuild | Rejected (DEC-001) |

## Concrete Examples / Shape Guidance

```ts
// agent-chat-texts.ts
const en = {
  chatWith: (name: string) => `Chat with ${name}`,
  steps: (count: number) => `${count} ${count === 1 ? "step" : "steps"}`,
  refusal: { already_continued: "Already continued.", … },
  …
};
export type AgentChatWords = typeof en;
const zhCN: AgentChatWords = { … };          // a missing or misspelled word does not compile
export const AGENT_CHAT_WORDS: Record<ShownLanguage, AgentChatWords> = { en, "zh-CN": zhCN };
```

| Topic | Chosen | Avoided | Why |
| --- | --- | --- | --- |
| A switch | Draw the same panel again | Remove and mount it again | It would lose the unsent text and the dictation |
| Steps and errors | Keep the call and the message; word them when drawing | Keep the words and translate them back | Words cannot be translated back |
| Who wrote an error's sentence | A mark set where the SDK makes the error | The code, or comparing the text | The node uses the same codes with its own reasons; a text is not a sign |
| Reading position | The first visible entry stays | The same `scrollTop` | Measured: up to 302 px off |
| Current table | An argument | A module variable that the parts set | Two parts can have different languages (`options.language`) |

## Change / Refactor Sequence

1. `shown-language.ts`, `application-language.ts`, startup; `sdk-failure.ts` and the clients. 2. The chat's model, reasons and outcomes to facts, English only: the existing tests keep passing except where they read the model's shape. 3. The chat's table, `drawTexts`, `setTexts`, Chinese. 4. The viewer. 5. Tests, browser checks, documents.

## Key Tradeoffs

- `describeStep` and `describeError` run at each drawing, also while a reply streams. They only make words.

## Risks

- Chinese and English texts differ in length: check the header, the card's buttons and the picker at 320 px in both.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001: every text of the eight files has a place in the table | Pass | `WORKING`'s reason was English text inside a refusal: own outcome |
| UC-001: a step, an error or a refusal that is shown when the language changes | Fixed | Stored words: facts |
| UC-001: the node cannot be reached: load, picker, send, stop, switch | Fixed (AR-001) | The SDK's own sentence was taken for a sent one: marked failure |
| UC-001: the node refuses a message with its reason, code `INPUT_REJECTED` | Pass | Not marked: shown as sent |
| UC-001: message matching after a settle | Pass | `presentUserMessage` stays decided once |
| UC-002: ended and maximized viewer | Pass | `ended` is a reason already; "Try again" moves into `draw()` |
| UC-003: failure after the language was told | Fixed | The language was dropped before drawing |
| UC-003: no provider, or a failure before one | Pass | Browser's language |
| UC-004: page hidden behind Settings | Pass | Layout is kept; `grow()` is not called, so the box is not measured while hidden |
| UC-004: picker open with a choice, a continue under way | Pass | State is in `CardState` and `PickerState`; focus returns by `data-focus-key` |
| UC-004: chat at its end | Pass | `drawTexts` follows only when the chat is at its end; following while working would move a reader |
| UC-004: scrolled up, with a step list open above | Fixed (AR-002) | Same `scrollTop`, other place: the first visible entry is held |
| UC-005: own language, AutoByteus switches | Pass | The part never listens to the client's |
| UC-006: application's listener before or after the chat's | Pass | `setTexts` draws again, so the last drawing has the new words |
| UC-006: `setTexts` with no conversation, closed panel | Pass | Same drawing |
| UC-007 | Pass | Standalone source; `onChange` never calls |
| Another conversation shown | Pass | `describeStep` / `describeError` are taken from the current one at each drawing |
| Dispose | Pass | The part's stop function; a later switch draws nothing |
| Dependencies, overlap, inventory | Pass | — |

## Guidance For Implementation

- `drawTexts()` runs at creation, on a language change and in `setTexts`: panel name, header name and initials, Close, "Latest", placeholder, box name, `lang`; then dictation and the state. Set `lang` to the shown language on the launcher, the panel and the viewer, so that a screen reader and the font fit; `lang=""` (unknown) on the user's and the agent's messages, which can be in any language.
- Holding the place, inside `drawTexts` when the chat is not at its end: find the first child of the log that is visible, remember its index and its distance from the log's top, draw without follow, set `scrollTop` from the child now at that index, and set "Latest" again. The state is the same before and after, so the index finds the same entry. `draw` keeps its rules for all other redraws.
- AC-001's test: for each state in Chinese, collect texts, `aria-label`, `title` and `placeholder`, take out the invented names and the reasons the test's node sent, and expect no Latin letters except "AutoByteus" and "Esc". The failures come from the SDK's own clients with a `fetch` and a WebSocket that fail; their reasons are not taken out. The fake DOM knows only what is used; extend it by what this needs.
- Browser checks: `application-chat-message-box-probe.mjs` and `application-computer-viewer-probe.mjs` bundle the SDK's source and need no node; a language case fits both (AC-005; picker and dictation of AC-004; 320 px). The reading position is checked with a step list open above, whose words wrap in one language only: with short words the shift is 0 to 2 px and proves nothing. `application-name-language-probe.mjs` already switches in Settings with a page open; a page with a chat there proves AC-004 on a built node.
- Take in `origin/personal` before the documents.
- Invented applications only; name no private application.
