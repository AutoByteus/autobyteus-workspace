# Design Spec: `request_user_action` as an ordinary tool, a better request, and the finished call as a plain card

Server paths are under `autobyteus-server-ts/`, web paths under `autobyteus-web/`, the contract under
`autobyteus-agent-presentation-contracts/`. "He" is the user.

## Solution And Approval Basis

- Current solution revision ID: `SR-033`
- Approved requirements baseline: `requirements-doc.md` at SR-031, `Approved` (see its Document Status); SR-032 and SR-033 change only the design
- Behavior-defining supplements: `tool-text.md` (binding word for word, the user, 2026-12-31); the Product Team's `ui-ux-spec.md` (revision 4, approved with my pass of 2026-12-31; path in the requirements' Document Status)
- User approval of the design: `Not required`
- Design status: `Ready for review`
- Investigation notes: `investigation-notes.md` (cited as N-…)
- Authorities read: `references/design-principles.md`, repository `DESIGN.md` (both 2026-12-31)
- Conflicts with the general principles: none

## Current-State Read

- One function decides whether a run has the tool: `buildRuntimeAgentToolExposure` (`src/agent-execution/shared/runtime-agent-tool-exposure.ts:111-118`). It gives it to every run with a member context
  outside an application and adds its name to the requested names. All other places read its flag (N-15).
- One parser defines the request: `parseUserActionRequest` (contract, `src/user-action-request.ts`). The tool, the stored open request, `get_agent_status`, the work journal and the web's form use it.
- `UserActionRequests.ask` (`src/user-action-requests/user-action-requests.ts:134-160`) replaces the run's open request silently.
- In the chat, `ToolCallSegment.vue` sends every successful request to `UserRequestSegment.vue`: the form while it is open, else a gray line of its own. Every other call is `ToolCallIndicator.vue`.
- His message carries each question as a quote with its answer (`utils/userActionRequests/answerMessage.ts`); questions he left out are missing, so numbers can't be told.
- The open-request list arrives over its own socket, the chat's rows over the run's stream. Neither waits for the other.
- When a listed request disappears, `userActionRequestsStore.applyMessage` deletes its draft (`forget`), so words typed in a replaced form are lost. For a run on another node a `watchEffect` in `UserRequestSegment.vue` does the same.
- `useShownOpenRequest` says `shown` for the open request's own row, and also for any `request_user_action` call that still runs. That is right for its question (must an earlier page be loaded?), not for "can its form stand".

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`: contract, server tool, every runtime's tool list, the chat on two shells, the phone's navigation, docs, live checks
- Architectural risk: `High`: a changed tool contract that every agent uses, a stored shape, two streams that meet in one form, and opt-in on every runtime
- Escalation trigger: a runtime where the tool or its note reaches an agent that does not list it; a text of `tool-text.md` that can't be used as written
- Content volume: `tool-text.md` and the pictures are payload; they don't make the size

## Architecture Investigation Evidence

| Source | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- |
| `runtime-agent-tool-exposure.ts:88-150`; readers in N-15 | One flag, five readers | DS-005: one condition in the owner | None |
| `autobyteus-agent-tool-resolver.ts:64-160`; `application-agent-tool-composer.ts:49-86` | The native runtime creates every requested name that the shared registry knows. It does not read the flag. An application's own route is taken out first | DS-005: the native resolver skips the name when the flag is off, else an application's agent that lists it would get ours (AC-012) | None |
| `agent-tool-mcp-catalog.ts:104-165`; adapter `isAvailable` | Over MCP the flag decides, also when the name is requested; an application's own tool wins | No change there | None |
| `src/startup/agent-tool-loader.ts:53` | The registry has it as "User Action Tools" | Editors offer it already; no web change (N-18) | None |
| `user-action-requests.ts:134-160`, `change()` | Asking is serialized, so two calls of one moment replace each other in order | Data Contract B: `ask` can say that it replaced one | None |
| `userActionRequestsStore.applyMessage`; the server's `ask` writes one new list | A replacement is one message: the old request gone, a new one of the same `agentRunId` | DS-006: a replacement is recognized there, for every chat, also one not on the screen | None |
| `electron/windows/windowsPortHolder.ts:4-5`; `windowNodeContextStore.ts:57-59` | On Windows, WSL's relay (`wslrelay.exe`) makes a port of the node's Linux listen on Windows' `localhost`; the app reaches its own node that way | A `localhost` address of an agent there opens in the Windows browser. The rule is `isEmbeddedWindow`, not `sharesThisComputersFiles` | None |
| `services/agentStreaming/handlers/toolActivityProjection.ts:123` | A tool's activity ID is its invocation ID | The phone's details screen takes the card's ID | An activity older than the kept ones shows "no longer available", as today (N-8) |
| Product reference, commits `36b4e7f3` and `d348c35e`, run in the browser on phone and computer | The two-requests rule works without a flash or a jump; recommendations are picked and filled in, and only what he touched goes with a chat message | DS-006, Data Contract D | In the product two streams meet; see DS-006 |
| How far apart parallel calls arrive | Not measured | - | The live check records it; the half second stays either way |

## Intended Change

The tool is given only where it is listed. Its input, texts and results are the settled ones. In the chat only the open request is a form; everything else is the ordinary card, whose details show the whole request. Answers keep their
questions' numbers. A recommended answer is there when the form opens.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-011; the tool's contract, exposure, texts and results; the request form; the finished card and its details; the phone's tap; his message; docs, glossary, tests
- Derived consumers of the request's shape: the stored open requests, `get_agent_status` (`waiting_for_user`), the work journal, the web's form, card, details and status tooltip. Decisions in "Data Contract"
- Deliberately left alone: the hands, the open-request feed and its message shape, when a request closes, other tools' summaries, the details screen's look, the agent and team editors, all definitions (nobody gets the tool added)
- Follow-ups: FU-001, FU-003, FU-004

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current path (evidence) | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Request closes -> `UserRequestSegment` gray line | -> `ToolCallIndicator` with the request's summary; details show it in full | DS-003, DS-006 |
| UC-002 | Changed | Send -> `withAnswers(filledIn)` -> `UserMessage` with questions | Every question goes along, a left-out one with the marker -> only answers shown, numbered | DS-002 |
| UC-003 | Changed | Tap on the phone sets the computer's tabs: nothing | -> `openCallDetails` -> `MobileActivityDetail` over the chat | DS-004 |
| UC-004 | Passing through | `goToActivity` -> Activity | Same; the clicked call is in view when the panel only opens now | DS-004 |
| UC-005 | Passing through | `MobileActivity` -> details | Same; the request written out | DS-004 |
| UC-006 | Passing through | Form -> Send | Same | DS-002 |
| UC-007 | New | `review_files` with files only | `review` with links and files | DS-001, DS-002 |
| UC-008 | New | - | The link row says where it opens | DS-002 |
| UC-009 | Changed | `other` with a name only | with `description` | DS-001, DS-002 |
| UC-010 | Changed | Every agent has it | Only where the definition or the Team lists it | DS-005 |
| UC-011 | Changed | Nothing recommended | The form shows `recommended` until he touches the question | DS-001, DS-002 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `tool-text.md` | Every word an agent reads of this tool | REQ-008, 010, 013; AC-013 | Copied word for word (DEC-014) | Binding |
| Product `ui-ux-spec.md`, `visual-references/`, running reference | Look, words, order, keys | REQ-001 to 007, 009, 011, 014 | Normative for the web; its files and stores are not | Approved (`d348c35e`), integrated (`dd0bcd9e`) |
| `evidence/real-calls.md` | 15 real calls | AC-009 | One case of the live check | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`, small
- Triggers:
  - Data contract: fires (tool input, stored open request, answer text). See "Data Contract".
  - Persisted-data transition: fires; `Directly Usable` with one accepted loss (DEC-009).
  - Several kinds or forms: fires. Native tool and MCP tool; agent and Team lists; phone and computer; own run and a run on another node. Each is traced below.
  - Behavior by absence: fires for "a left-out question is missing from the message"; replaced by an explicit marker. A missing draft entry means "not touched" (Data Contract D); it lives only in this window and one function reads it.
  - Derived data: fires. What was asked is read by card, details, form, journal. One parser; one summary function.
  - Ownership overlap: fires for "which request is shown as a form": today each row decides it. One owner now (`userActionFormStore`).
- Deliberate deviations: none
- Root cause: `Ownership Overlap` for the finished call (a second presentation beside the card), else `No Design Issue Found`
- Refactor needed now: `Yes`, bounded: the gray line and its words go
- Residual risk: none deferred

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Location: this section. Shown to the user: yes, he settled it sentence by sentence on 2026-12-31 (`requirements-doc.md`, "The Tool's Input").

**A. The request** (`UserActionRequest`; tool input, stored in `open-requests.json`, `waiting_for_user`)

| Action | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- |
| `answer_questions` | `questions[1..10].text` | The question | agent | form, card, details, journal, answer text |
| | `.choices?` | 2 or more different answers | agent | form, details |
| | `.recommended?` | The answer the agent recommends; with `choices` one of them, word for word | agent | form (picked or filled in, mark), details (mark) |
| | `.multiple?` | Several picks; only with `choices` | agent | form |
| | `.optional?` | May stay empty | agent | form |
| `review` | `links?` | Web addresses, `http://` or `https://` | agent | form, card, details, journal |
| | `reference_files?` | Absolute paths of existing files | agent | same |
| | `description?` | Up to 300 characters | agent | form, details |
| `other` | `action_name` | The act, up to 60 characters | agent | form, card, details, journal |
| | `description?` | as above | agent | form, details |
| | `computer_id?` | A computer of the run | agent | form's Show button |

Invariants, all in the parser: at least one entry in `links` and `reference_files` together; an empty list or text counts as not given (as today); an argument that belongs to another action is refused with the text of `tool-text.md`; lengths count
characters (`[...text].length`); `recommended` is trimmed and compared with the trimmed choices. Parsing a parsed request gives the same request, because the store reads through the parser. The parser needs its own checks, in this order: the
action, arguments of other actions, the missing argument, then the shapes; zod's words must not reach an agent for the cases `tool-text.md` names.

**B. The result of a call**: `{ request_id, message }`, as today. `message` is the "Asked" text; when the call replaced an open request of the same run, the "replaced" text follows it. The web reads only `request_id`.

**C. The answer text** (his message to the agent; owner `utils/userActionRequests/answerMessage.ts`)

As today a heading line, then for each question its text as a quote and the answer under it. New: every question of the request is there whenever the message carries an answer. A left-out one has the fixed line `(no answer)` as its answer, the
same in every language. `readAnswers` gives `answer: null` for exactly that line. So a question's number is its place, and nothing has to be stored.

```text
[Answers to your request_user_action]
> Which date should it be?
Saturday, 14 March

> How many guests come?
(no answer)

> Which room?
The garden room
```

| Case | Example | Shown under "You" |
| --- | --- | --- |
| Several, one left out, Send | above | `1. Saturday, 14 March` `2. No answer` `3. The garden room` |
| The same beside a chat message | words, blank line, above | `1. …` `3. …`, then his words |
| All left out, Send | three blocks with `(no answer)` | one "No answer" |
| Nothing of his own filled in, chat message | only his words | his words |
| One question, a review, an act | one block | the answer |
| Sent before this change | blocks only for answers | the answers; several are numbered by place (accepted, requirements "Data Continuity") |

**D. The draft of a form** (memory of the window, `userActionAnswersStore`): an entry holds the request, its run's ID (new) and the draft. `answers[i]` exists only when he picked or wrote something in question i; then the answer is his, also when it equals the recommendation, and also
when he emptied it (`''`). No entry means that he has not touched the question, and the form shows the recommendation. "Use recommended" removes the entry. The recommendation is never copied into the draft, so nothing has to keep the two apart.

| Reader | Untouched question | Touched question |
| --- | --- | --- |
| Form | the recommendation, or empty | his entry |
| Send (`all`) | the recommendation, or left out | his entry; empty is left out |
| Chat message (`own`) | left out | his entry; empty is left out |
| Replaced form -> message box | nothing | text he wrote; picks go away |

`sending` becomes `'answer' | 'message' | null` (today a boolean that only the form's Send sets): what of his is on its way for this request. `activeContextStore.deliver` sets it before it sends and clears it with the outcome; the form reads it for
"Sending…" (`'answer'`), the form store for "on its way" (both).

**When a draft ends.** Each case has one owner and one moment:

| Case | Owner | Moment | His own words |
| --- | --- | --- | --- |
| Something of his was on its way, and it was delivered, or it was not but this node lists no request of the run any more (it closed the request meanwhile, so the message arrived). For a run on another node only "delivered" counts | `activeContextStore.deliver` | the outcome, before `sending` is cleared; also when the request is no longer listed | sent, or his to leave out |
| The request is gone from the list, its run has no other one, and nothing of his is on its way (answered on another device, run ended) | `userActionRequestsStore.applyMessage` | the list message. With `sending` set the draft stays for the row above | end with it, as today |
| Another request of the same run replaced it | `userActionFormStore` | its form goes from the chat; for a chat that is not on the screen, when it is opened | go into the message box |
| The window's node changes | `userActionRequestsStore.reset` | as today | end |

So a draft that is still there for a request that is no longer open is one that was replaced; no mark is needed for it.

### Data Contract Validation

| UC ID | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-007 | Call with links and files; form; "Looks good" | A `review` | A in store; C one block | Yes |
| UC-007 | `review_files`; no entry; `ftp://…`; `links` with `other` | - | refused, the open request stays (parse comes before `ask`) | Yes |
| UC-008 | `http://localhost:3000` | A `links`; the window's and the run's node | - | Yes |
| UC-009 | 301 characters; `description` with questions | - | refused | Yes |
| UC-011 | `recommended` in `choices`, without choices, not in them | A | D; C without the mark; refused | Yes |
| UC-002 | Every row of the table under C | C | - | Yes: the marker came from this walk |
| UC-001 | Two calls in one turn | B of the second | store has the second only | Yes |
| UC-010 | Open request of a run that no longer has the tool | store | removed by his next message | Yes (N-17) |

- Checks against existing data: none needed. The store holds only open requests; 15 real calls (`evidence/real-calls.md`) were read against the shape: all fit, `review_files` as `review`.

## Persisted Data / State Transition Decision

- Stored subjects: `<app data>/user-action-requests/open-requests.json` (a handful of entries); the chat history (calls and messages)
- Decision: `Directly Usable — No Migration`. Entries of `answer_questions` and `other` keep their shape. An open `review_files` is not valid any more: `storedRequestOf` leaves it out with a warning, the chat shows the plain card and he can write (DEC-009,
  accepted). A finished `review_files` call in the history is a card without gray text; its arguments are in the details. Old answer texts read as before.
- A migration would keep at most one form of a day-old tool open. Not worth it.

## Data-Flow Spine Inventory

| Spine | Scope | Use cases | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 001, 007, 009, 011 | - | Agent calls the tool | The form stands in his chat | `UserActionRequests` | The request |
| DS-002 | Primary | 002, 006, 007, 008, 011 | - | He sends | The agent has the answer, he sees it | `activeContextStore` | The answer |
| DS-003 | Return-Event | 001 | DS-002 at `UserActionRequests` | The request closes | The plain card | `UserRequestSegment` | Back to the original call |
| DS-004 | Primary | 001, 003, 004, 005 | - | Tap or click on a card | The whole request | phone: `useMobileNavigation`; computer: `ActivityFeed` | Reading it later |
| DS-005 | Primary | 010 | - | He edits an agent or a Team | The agent has the tool or not | `buildRuntimeAgentToolExposure` | Opt-in |
| DS-006 | Bounded local | 001 | DS-001 at `userActionFormStore` | Open request or its row changes | One form is shown | `userActionFormStore` | Two requests in a row |

**Area:** the files in "Target Subsystem / Folder / File Mapping".

## Primary Execution Spine(s)

- DS-001: `Agent -> tool adapter (native or MCP) -> requestUserAction -> UserActionRequests.ask -> UserActionRequestsFeed -> socket -> userActionRequestsStore -> activeContextStore.openRequestId -> userActionFormStore -> UserRequestSegment -> RequestCard`
- DS-002: `RequestCard -> useUserActionCard.submit -> withAnswers -> activeContextStore.sendAnswer -> run stream -> agent run (USER_MESSAGE) -> UserActionRequests closes it`; the message returns over the run's stream `-> UserMessage`. From the message
  box: `activeContextStore.send -> withAnswers` with the questions he touched.
- DS-004 phone: `ToolCallIndicator -> useMobileNavigation.openCallDetails -> MobileRunTargetView -> MobileActivityDetail -> AskedRequest`; computer: `ToolCallIndicator -> agentActivityStore highlight + tab -> ActivityFeed -> ToolActivityItem -> AskedRequest`
- DS-005: `Editor -> definition or Team -> selectedToolNames -> buildRuntimeAgentToolExposure -> MCP catalog / native resolver / note / Antigravity's eager tools -> agent`

## Bounded Local / Internal Spines (If Applicable)

DS-006, for the chat on the screen, in `userActionFormStore`. F is the request that stands as a form, O the open one (`activeContextStore.openRequestId`).

**O is open** as long as the node lists it for this run (`userActionRequestsStore.requests`), or, for a run on another node, as the chat's rows say. Whether the chat can take a message now plays no part: `openRequestId` loses its `read_only` condition. While the target is `read_only` (an Org's chat whose
connection returns, a stop, a settings save), the form stands with all he entered, he can go on filling it in, and its buttons wait as while something is being sent.

**O's row stands** when the chat holds the call that resolved to this ID (`askedUserActionOf(segment)?.id === O`), because only then can the row show a form. A call that still runs does not count: the list tells of a request before its call has returned. `requestRow(state, id)` in
`askedUserAction.ts` reads the rows once and says `stands`, `running` or `missing`; `useShownOpenRequest` takes the first two as `shown`, as today, and only the form store asks for `stands`.

The first row that fits holds:

| # | F | O | Then |
| --- | --- | --- | --- |
| 1 | A, something of his on its way (`sending`) | any | nothing until the outcome; then the rows below |
| 2 | A, and its draft has ended: it was delivered | any | F goes. If a request is open, row 5 |
| 3 | A | none | F goes |
| 4 | none; the chat was just opened or switched | open | F = O as soon as its row stands |
| 5 | none; the chat was open already | open | O stands as a card. F = O when it has been open for 500 ms, it is still the open one, and its row stands |
| 6 | A | A | nothing |
| 7 | A | B, its row does not stand yet | A's form stays with its draft; its buttons wait, and `submit` compares with `openRequestId`, as today |
| 8 | A | B, its row stands | F = B, in one step: A becomes the card, B the form |

After every step the store ends the replaced drafts of this run: each entry whose request is neither F nor O and has nothing on its way. Its own words go into the message box, in the order of the questions, one line for each field, before what stands there. So in row 7 nothing
is taken yet, in row 8 it happens with the swap, and what he types until then goes along. A chat that is opened later has its replaced drafts ended in row 4. A step runs before the page changes, so a form whose draft has ended is gone before it could ask for a new one.

`settling`: from the moment F gets a value, for 500 ms, the form takes no click or tap, because its Send can be ready at once (TR-020). As F gets a value only when the row stands, the time begins when the form is there.

**A run on another node.** There O comes from the chat's rows (`requestOpenInChat`), so B's row always stands and row 7 does not occur. No list tells how A closed, so the store reads it from the rows, when it ends A's draft: O is none, or a message of his follows A's row -> he answered it
elsewhere, and the draft ends without words; else B replaced it, and its words go into the message box. This replaces the `watchEffect` in `UserRequestSegment.vue`.

**Place and focus of a swap** belong to `useRequestInFeed`, which has the feed and lives longer than both rows. It watches `formRequestId`. Before the page changes it notes where A's form began and whether the focus is in it. After the change it puts A's card there, moves the chat only
as far as B's form needs, and, when the focus was in A's form, focuses B's form as a whole (its root takes the focus, not its fields), so the phone's keyboard closes and keys he still types do nothing. When the focus was elsewhere, such as in the message box, it stays. When A's form was
not in view, nothing moves.

**The cursor in the message box.** Words are put in front while he may write there: the message box keeps his cursor at the same distance from the end when its text is changed from outside.

Accepted: after a page reload the list can arrive after the chat is open, and the form then follows row 5 instead of row 4, half a second late.

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The parser accepts or refuses in plain words. The tool checks that files exist and that the computer is the run's. `ask` stores the request in place of an older one and says so. The list reaches every window; the chat on the screen shows one form. | request, run | `UserActionRequests` | parser, file and computer checks |
| DS-002 | The form's draft becomes the answer text. Send takes every question as the form shows it. A chat message takes only the questions he touched. The node closes the request at his message, as today. | draft, answer text | `activeContextStore` | `answerMessage`, `requestAnswers` |
| DS-004 | The card names the call; its details parse the same arguments and write the request out. On the phone the details are an entry over the run screen, which stays mounted, so Back finds his place. | call | see inventory | `askedRequest` summary, `useAddressReach` |
| DS-005 | The names of the definition and the Team arrive together. Only when they hold the tool, and the run is a chat outside an application, is the flag on. | tool list | exposure | - |

## Spine Actors / Main-Line Nodes

Agent, `requestUserAction`, `UserActionRequests`, `userActionRequestsStore`, `activeContextStore`, `userActionFormStore`, `RequestCard`, `ToolCallIndicator`, the details.

## Ownership Map

```text
buildRuntimeAgentToolExposure (src/agent-execution/shared/runtime-agent-tool-exposure.ts:103; existing, modified)
- Decides: Now: every chat run has the tool. After: only a chat run whose names hold it.
- Holds, Creates, Starts, Publishes to: none
- Used by: DS-005

resolveAutoByteusAgentTools (…/autobyteus/autobyteus-agent-tool-resolver.ts:48; existing, modified)
- Decides: which requested names become native tools. After: not this one while the flag is off.
- Does not own: whether the run may have it (exposure)

parseUserActionRequest (contract src/user-action-request.ts:45; existing, modified)
- Decides: what a valid request is, and the words of a refused shape
- Used by: DS-001, DS-002, DS-004, journal, status

requestUserAction (src/agent-tools/user-action/request-user-action.ts:6; existing, modified)
- Decides: files exist; the computer is the run's; the result's words
- Does not own: what is open (UserActionRequests)

UserActionRequests (src/user-action-requests/user-action-requests.ts:71; existing, modified)
- Decides: one open request for each run; when it closes. After: also reports whether `ask` replaced one
- Holds or writes: open-requests.json; Creates: request IDs; Publishes to: its change listeners

userActionRequestsStore (stores/userActionRequestsStore.ts; existing, modified)
- Decides: which requests are listed. After: ends the draft of a gone request only when its run has no other one in the same list
- Holds: the received list, answered here
- Does not own: the drafts of replaced requests (userActionFormStore ends them), what is delivered (activeContextStore)

userActionAnswersStore (stores/userActionAnswersStore.ts; existing, modified)
- Decides: what of a draft are his own words
- Holds: drafts by request, with the run's ID and only what he touched. After: gives the drafts of a run; ends one, and returns its words
- Does not own: the message box's text (AgentContext.requirement)

userActionFormStore (stores/userActionFormStore.ts; planned)
- Decides: which open request stands as a form in the chat on the screen, whether it takes input yet, and when a replaced draft ends (DS-006)
- Holds: that ID, the time it settles; Starts: two 500 ms timers, cleared at a change
- Hands the words of a replaced draft to the message box of its chat
- Does not own: which request is open (activeContextStore.openRequestId)

activeContextStore (stores/activeContextStore.ts:282-345; existing, modified)
- Decides: the open request of the chat; sends answers and messages. After: `openRequestId` says only what is open, also while the chat can't take a message; a message takes only the questions he touched; `deliver` sets and clears `sending` of the request's draft and ends the draft when delivered, for form and message box alike
- Publishes to: the run's stream

useRequestInFeed (composables/userActionRequests/useRequestInFeed.ts; existing, modified)
- Decides: where the chat stands and who has the focus when a request opens or one form replaces another
- Holds: during a swap, where the first form began and whether the focus was in it
- Does not own: which form stands (userActionFormStore)

toolDisplaySummary (utils/toolDisplaySummary.ts:130; existing, modified)
- Decides: a call's one line. After: also for this tool, from the parsed request
- Used by: card, phone's Activity rows, details

useMobileNavigation (composables/mobile/useMobileNavigation.ts; existing, modified)
- Decides: the phone's entries. After: `activityItem` on `screen=run` is a call's details over the chat
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Owner behind it | Why | Must not own |
| --- | --- | --- | --- |
| `RequestUserActionTool` (native), `RequestUserActionMcpAdapterProvider` (MCP) | `requestUserAction` | The two ways a runtime calls a tool | Checks or words of their own |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk on the main line |
| --- | --- | --- | --- | --- | --- |
| `answerMessage.ts` | DS-002 | `activeContextStore`, `UserMessage` | Writes and reads the answer text | One format, one file | Two readings of a number |
| `requestAnswers.ts` | DS-002 | the form, the store | The form's name; the parts to send, all or only his own | One place that lays the draft over the recommendations | Recommendations sent unasked |
| `useAddressReach.ts` | DS-002, DS-004 | link rows | Whether an address opens here, else the node's name | Form and details show the same | A dead link |
| `useRequestInFeed.ts` | DS-006 | `AgentConversationFeed` | Where the chat stands, and the focus, when forms swap | The feed owns its scroll, and it outlives both rows | Jumps; the focus lost to the page |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision | Why new |
| --- | --- | --- | --- | --- | --- |
| Plain card, details | tool card, activity detail | `components/conversation`, `components/mobile` | `ToolCallIndicator`, `MobileActivityDetail`, `ToolActivityItem` | Extend | - |
| Which node a run or window is of | nodeName, remoteRunFileNode, isEmbeddedWindow | stores, composables | `remoteRunFile.ts:14`, `windowNodeContextStore.ts:57`, `nodeStore.ts:190`, `utils/remoteAccess/nodeName.ts:5` | Reuse in `useAddressReach` | No one combines them; two users |
| Opening a link | openExternalLink | utils | `utils/externalLink.ts` | Reuse | - |
| Which request is the form | openRequestId, shown request | composables, stores | `useShownOpenRequest.ts` finds a request's row; nothing holds time or a swap | Create `userActionFormStore`; one reading of the rows (`requestRow`) for both questions | The row component is made anew for each row, so it can't hold a rule over two rows |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Risk | Action |
| --- | --- | --- | --- | --- | --- |
| The action for files and links | `review` | Yes | Yes | - | `review_files` disappears everywhere |
| What the agent advises | `recommended` | Yes | tool, code, UI "(recommended)" | - | - |
| Finished request | the tool call card | Yes | - | "closed line" in code and docs | Removed |

GLOSSARY.md, "User action request": the text names answers, a review of links or files, or another action, and that an agent has the tool only when its definition or Team lists it.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner chosen, or reason | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | How a finished request looks | `UserRequestSegment` gray line; `ToolCallIndicator` | One owner | `ToolCallIndicator` | Gray line removed |
| 1 | What was asked, read from arguments | `askedUserActionOf`; journal; new summary and details | One owner | `parseUserActionRequest`; `askedUserActionOf` only adds the ID of a successful call | No second reading as in the design reference |
| 1 | One-line text | `askedLine`; `getToolDisplaySummary`; journal `askUser` | One owner in the web; the journal separate | `getToolDisplaySummary`. The journal writes a sentence for a file (`discovery-tool-converters.ts:80`), full paths and addresses, no numbers; a new card style changes only the web | `askedLine` removed |
| 1 | "Open" of a request | `openRequestId`; whether the chat can take a message now; form store | Three facts, one owner each | Open is the node's fact: the list, for a run of another node the chat's rows. `openRequestId` holds only this; today it is also empty while the target is `read_only` (`activeContextStore.ts:284`), for example when an Org's chat has lost its connection. Whether he can answer now is the target's `access`. The form is time and rows on this screen | The access condition leaves `openRequestId`; the form's buttons read `access` |
| 1 | When a draft ends | list message, delivery, the form store, today also the segment | Separate cases, one owner each | Table "When a draft ends" (Data Contract D) | The list message no longer ends a replaced draft; the segment ends none |
| 1 | Something of his is on its way | `draft.sending`; `context.submissionPending` | Separate owners | `sending` belongs to one request and lasts until its outcome is known; `submissionPending` to the chat's box, also without a request. A new way of sending an answer changes only the first | `deliver` sets `sending`, not the form |
| 1 | The tool may be used | exposure flag; native resolver | One owner | The resolver reads the flag | - |
| 1 | What a question's answer is now | the form; Send; a chat message; words for the message box | One owner | `requestAnswers.ts`: `answerOf(question, draft, index)` for form and Send; the other two read only entries of the draft | No recommendation is written into a draft |
| 2 | Repeated | - | Nothing new | - | - |

## Ownership Boundaries

- The node owns what is open; a window never closes or replaces a request itself.
- Only `answerMessage.ts` knows the heading, the quotes and the marker.
- Only the exposure decides who has the tool. No runtime adds it.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden | If too thin |
| --- | --- | --- | --- | --- |
| `UserActionRequests` | file, IDs, order of changes | `requestUserAction`, feed, status | Reading `open-requests.json` elsewhere | Add a method |
| `userActionFormStore` | timers, swap, end of replaced drafts | `UserRequestSegment`, the feed | A timer in a row or in the form; a row that ends a draft | Add a field |
| `answerMessage.ts` | the text format | form, store, message | Matching the marker elsewhere | Add a field to `AnswerPart` |

## Dependency Rules

| From | To | Used by | Allowed? |
| --- | --- | --- | --- |
| `utils/toolDisplaySummary.ts` | the contract's `parseUserActionRequest`, directly | DS-004 | Allowed |
| `utils/toolDisplaySummary.ts` | `utils/userActionRequests/*` | - | Forbidden (closes `utils` <-> `utils/userActionRequests`) |
| `stores/userActionFormStore.ts` | `activeContextStore`, `userActionAnswersStore`, `utils/userActionRequests/{askedUserAction,requestAnswers}.ts` | DS-006 | Allowed |
| `stores/*` | `composables/userActionRequests/*` | - | Forbidden (closes a folder cycle) |
| `stores/userActionRequestsStore.ts` | `userActionAnswersStore` | DS-001 | Allowed (exists) |
| `activeContextStore`, `userActionAnswersStore`, `userActionRequestsStore` | `userActionFormStore` | - | Forbidden (back edge) |
| `components/progress`, `components/mobile`, `components/conversation/userAction` | `components/userAction/*` | DS-002, DS-004 | Allowed |
| `components/userAction` | `components/conversation`, `components/mobile`, `components/progress` | - | Forbidden (back edge) |
| Runtime backends | `REQUEST_USER_ACTION_TOOL_NAME` to add it | - | Forbidden |

| Contract | Owner | Imported by | Spine |
| --- | --- | --- | --- |
| `UserActionRequest` | the contracts package | server tool, store, status, journal; web | DS-001, DS-002, DS-004 |
| Open-request list message | `user-action-requests-feed.ts`; web type `types/userActionRequests.ts` | unchanged | DS-001 |

Checked on 2026-12-31 with all these imports as stubs on a clone of the branch: `check:module-cycles` ends with exit 0, no new folder pair. Its two review findings are the new folder `components/userAction` and the edges of this table; accepted.

Collaborators: `userActionFormStore` gets its stores as the other stores do (`useXStore()` in setup). `configureRequestUserAction` stays as it is (set once at start, throws when missing). No new binding.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `UserActionRequests.ask(agentRunId, request)` | open request | Store it; `{ requestId, replaced: boolean }` | agent run ID | `replaced` is read inside the serialized change |
| `partsToSend(request, draft, t, scope)` in `requestAnswers.ts`, `scope: "all" \| "own"` | answers | Every question with `answer: string \| null`; empty when nothing in scope is filled in | - | Send `all`, message `own` (only entries of the draft) |
| `userActionFormStore.formRequestId`, `.settling` | the chat's form | See DS-006 | request ID | Read only |
| `useMobileNavigation().openCallDetails(activityId)`, `.openCallId` | a call's details over the chat | An entry on `screen=run` | activity ID | Next to `openActivityItem`, whose Back goes to the list |

## Interface Boundary Check

| Interface | Singular? | Identity explicit? | Selector risk | Action |
| --- | --- | --- | --- | --- |
| all four | Yes | Yes | Low | - |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Owners served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| Presentation contracts | The request's shape | 001, 002, 004 | all | Extend | `dist/` is committed; build it |
| Server agent tools, user action requests | Tool, open requests | 001 | `UserActionRequests` | Extend | - |
| Agent execution, tool exposure | Who has it | 005 | exposure | Extend | - |
| Web user action requests | Form, answers | 001, 002, 006 | see map | Extend | - |
| Web tool cards and Activity | Card, details | 003, 004 | see map | Extend | - |

## Draft File Responsibility Mapping

As in the final mapping; the draft put the 500 ms rule into `UserRequestSegment.vue`. Moved out, because two rows can't share it.

## Reusable Owned Structures Check

| Structure | File | Subsystem | Why shared | Redundant removed? | Overlap removed? | Must not become |
| --- | --- | --- | --- | --- | --- | --- |
| The request written out | `components/userAction/AskedRequest.vue` | user action | Phone details and Activity | Yes | Yes | A second form |
| Address reach, address text | `useAddressReach.ts`, `AddressText.vue` | user action | Form and `AskedRequest` | Yes | Yes | A general link component |

## Shared Structure Tightness Check

| Structure | One meaning per field? | Redundant removed? | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| `UserActionRequest` | Yes | Yes | Low | `links`/`reference_files` stay optional in the type; readers take an empty list for a missing one |
| `AnswerPart` | Yes: `answer: string \| null` | Yes | Low | Null only from the marker |
| `RequestDraft` | Yes: an entry in `answers` is what he picked or wrote; `sending` is what is on its way | No "touched" list, no copied recommendation, no "replaced" mark | Low | See Data Contract D |

## Final File Responsibility Mapping / Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility after the change | Replaced by |
| --- | --- | --- | --- |
| contract `src/user-action-request.ts`, `dist/*`, `tests/user-action-request.test.mjs` | Modify | Shape A, refusals of `tool-text.md` | - |
| `src/agent-tools/user-action/request-user-action-tool-contract.ts` | Modify | Description and arguments, word for word | - |
| `src/agent-tools/user-action/request-user-action.ts` | Modify | Files and computer checks, result B, "can't be asked from here" | - |
| `src/agent-tools/user-action/request-user-action-tool.ts`, `request-user-action-binding.ts`, MCP adapter provider | Keep | - | - |
| `src/agent-tools/mcp/agent-tools-mcp-instructions.ts` | Modify | The new note | - |
| `src/user-action-requests/user-action-requests.ts` | Modify | `ask` returns `replaced`; the same refusal text | - |
| `src/user-action-requests/user-action-requests-feed.ts` | Keep | - | - |
| `src/agent-execution/shared/runtime-agent-tool-exposure.ts` | Modify | The flag needs the name in the list; the automatic add goes | Definition or Team |
| `src/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.ts` | Modify | Skips the tool while the flag is off | - |
| `…/autobyteus-runtime-tool-exposure.ts`, `agy-agent-run-backend-factory.ts`, session registry, `agent-tool-mcp-catalog.ts` | Keep | They follow the flag | - |
| `src/agent-work-journal/rendering/platform/discovery-tool-converters.ts` | Modify | `review`: addresses, then paths | - |
| `src/agent-collaboration/execution/task/delegated-agent-status.ts` | Keep | Passes the request on | - |
| `utils/userActionRequests/askedUserAction.ts` | Modify | Also: the request of any call's arguments, or null; `requestRow`; whether a message of his follows a request's row | - |
| `utils/userActionRequests/requestAnswers.ts` | Modify | Name of the form for links and files; a question's answer now, recommendation included; parts to send; `askedLine` goes | `toolDisplaySummary` |
| `utils/userActionRequests/answerMessage.ts` | Modify | Marker, `null` | - |
| `utils/toolDisplaySummary.ts` | Modify | The request's one line and its tooltip | - |
| `utils/toolCardPresentation.ts` | Keep | The summary is already part of its witness values | - |
| `types/userActionRequests.ts` | Modify | `AnswerPart.answer: string \| null`; `RequestDraft.sending` | - |
| `stores/userActionAnswersStore.ts` | Modify | Entries with their run; ends one and returns his own words | - |
| `stores/userActionRequestsStore.ts` | Modify | Leaves the draft of a replaced request; `markAnswered` no longer ends a draft; `forgetPeerRequest` goes | `userActionFormStore`, `deliver` |
| `stores/userActionFormStore.ts` | Add | DS-006 | - |
| `stores/activeContextStore.ts` | Modify | `openRequestId` without the `read_only` condition; a message takes only the questions he touched; `deliver` owns `sending` and the end of a delivered draft | - |
| `composables/userActionRequests/useUserActionCard.ts` | Modify | Links, description, recommendation (shown, emptied, taken back), `settling`; its buttons wait while something is being sent, the target is `read_only`, or another request is open; no longer sets `sending` | - |
| `composables/userActionRequests/useShownOpenRequest.ts` | Modify | Asks `requestRow` | - |
| `composables/userActionRequests/useRequestInFeed.ts` | Modify | Also place and focus of a swap | - |
| `components/agentInput/AgentUserInputTextArea.vue` | Modify | Keeps the cursor when its text is changed from outside | - |
| `composables/userActionRequests/useAddressReach.ts` | Add | Where an address opens | - |
| `components/conversation/segments/ToolCallSegment.vue` | Modify | Passes the card's presentation on | - |
| `components/conversation/userAction/UserRequestSegment.vue` | Modify | The form when the form store names it, else `ToolCallIndicator`; one root with `data-user-action-request`; the form's root can take the focus; the `watchEffect` goes | `userActionFormStore` |
| `components/conversation/userAction/RequestCard.vue` | Modify | As the UI specification | - |
| `components/userAction/{AskedRequest,AddressText,RecommendedMark}.vue` | Add | As the UI specification | - |
| `components/conversation/UserMessage.vue` | Modify | Numbered answers, no questions | - |
| `components/conversation/ToolCallIndicator.vue` | Modify | On the phone `openCallDetails` | - |
| `composables/mobile/useMobileNavigation.ts` | Modify | `openCallId`, `openCallDetails`, its parent for Back | - |
| `components/mobile/runScreen/MobileRunTargetView.vue` | Modify | `MobileActivityDetail` over the chat, as `MobileActivity` shows it over its list | - |
| `components/mobile/views/MobileActivityDetail.vue`, `components/progress/ToolActivityItem.vue` | Modify | `AskedRequest`; the phone's "Arguments" start closed for it | - |
| `components/progress/ActivityFeed.vue` | Modify | The clicked call is in view also when the panel opens (TR-008) | - |
| `localization/messages/{en,zh-CN}/userActionRequest.ts` | Modify | New words; the `asked.*` and `review_files.*` keys go | - |
| `components/workspace/agent/{AgentConversationFeed,AgentEventMonitor}.vue` | Modify | Hand the shown form to the feed's placing | - |
| `demo/streams/index.ts` | Modify | Only where it uses the old action | - |
| Docs: server `docs/modules/agent_tools.md`, `agent_tools_mcp_server.md`, `antigravity_cli_runtime.md`, `applications.md`, `run_history.md`; web `docs/agent_execution_architecture.md`, `docs/remote_access.md`; `GLOSSARY.md`, `TEST-CATALOG.md` | Modify | The behavior after this change | - |

## Applied Patterns (If Any)

A small state machine in `userActionFormStore` (DS-006).

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Reason |
| --- | --- | --- | --- | --- |
| existing `userAction`/`userActionRequests` folders | as today | Yes | Low | - |
| `components/userAction` (new) | beside the shells | Yes: parts of a request that the chat, the phone's details and Activity show | Low | In `components/conversation` they would close a cycle with `components/mobile` |

## Legacy Removal Policy (Mandatory)

- Obsolete: the closed line, the action `review_files`, the automatic exposure
- Kept compatibility: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced by | Notes |
| --- | --- | --- | --- |
| Gray line, `closedLine`, `openActivity` in `UserRequestSegment.vue` | One card for all calls | `ToolCallIndicator` | - |
| The `watchEffect` of `UserRequestSegment.vue`, `forgetPeerRequest` | One owner for replaced drafts | `userActionFormStore` | Tests in `requests.spec.ts` |
| `askedLine`, `userRequest.asked.*` | Only the gray line used them | `getToolDisplaySummary` | - |
| `review_files` in contract, tool, web, tests, docs | Renamed | `review` | History keeps old calls |
| The automatic add in the exposure and tests that expect it | REQ-012 | Definition or Team | - |
| Questions under "You" in `UserMessage.vue` | REQ-002 | The opened card | - |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Instead |
| --- | --- | --- | --- |
| `review_files` as a second name | Agents in a running chat know it | Rejected (DEC-009) | They get the refusal with the valid actions, and the new tool text at the next start |
| Adding the tool to existing agents | So nobody loses it | Rejected (DEC-013) | He ticks it; the release notes say so |
| Reading old answers with guessed numbers | An old left-out answer | Rejected | Accepted loss |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Exposure | `enabled = names.has(TOOL) && !!member && !application` | Adding the name and filtering later | One place |
| His own answers | An entry in `draft.answers` | Comparing with the recommendation; copying the recommendation into the draft with a flag beside it | He picks another choice and then the recommended one again: that is his answer (UI specification). A copy with a flag must be kept right |
| Left out | `(no answer)` once in `answerMessage.ts` | `t('userRequest.noAnswer')` in the text | A reader in another language could not tell it from an answer |

## Change / Refactor Sequence

1. Contract with tests; build `dist`.
2. Server: exposure and native resolver; tool texts, results, `ask`; journal; unit tests.
3. Web: contract readers, answer text, message, summary, card; remove the gray line.
4. Web: details on phone and computer, the phone's tap, Activity in view.
5. Web: form (links, description, recommendation), then `userActionFormStore` with the swap, the end of drafts, the focus and the message box.
6. Docs, glossary, catalog. Live check. The beta with the release guide (his word is given); release notes: an agent has the tool only when it or its Team lists it.

## Key Tradeoffs

- A question in the answer text costs the agent a few words, and saves a stored number.
- The half second is only waited when no form stands: with a form, the change is at once and the pause is in the taps.
- A recommendation that is already filled in saves work, but could be sent unread. Send stays his act, and the mark shows whose answer it is (his decision, SR-030). The half second without taps on every new form keeps a tap that was meant for the chat from sending it.

## Risks

- Agents ask in their reply instead of with the tool, or too often: AC-009 measures it; new words need the user (DEC-014).
- With several picks the agent can recommend only one choice, so the form starts with one. He adds the others. Accepted (DEC-015).
- Parallel calls of a runtime may come more than half a second apart: then the swap rule holds; the live check notes the gap.

## Design Walk (Mandatory)

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001, one request answered | Pass | - |
| UC-001, two in one turn | Pass | Row 5; the first never becomes a form |
| UC-001, second while he types: list, then B's row runs, then its result | Fixed (AR-001, AR-002) | Row 7 until the result: A's form with his text, and what he still types. Row 8: words taken, B's form, `settling` begins. A running call no longer counts; the list message no longer deletes the draft |
| The same, the chat not on the screen | Pass | The draft stays; row 4 ends it when the chat is opened, words into that chat's box |
| UC-001, second while his answer or his chat message travels | Fixed (AR-002) | Row 1. Delivered: row 2, no word reaches the box. Not delivered: rows 7 and 8, his words into the box. The list empties before the outcome: still row 1; `deliver` ends the draft with the outcome, whatever it is |
| A message of his was waiting before B was asked, so B stays open | Pass | Row 2, then row 5 |
| UC-006, 011: an Org's chat loses its connection and gets it back, with a changed pick and typed words in the form; the same while the Org's settings are saved | Fixed (AR-006) | A stays listed, so O and F stay: the form with all he entered stands, only its buttons wait. Nothing is taken, nothing starts anew |
| UC-006: his answer to an Org's agent travels; the connection is lost meanwhile | Fixed (AR-006) | Row 1: the form says "Sending…". Not delivered and still listed: row 6, the form with the notice, as in every other chat |
| Focus in A's form, in the message box, elsewhere; phone's keyboard | Fixed (AR-004) | `useRequestInFeed` |
| UC-002, all rows of table C | Fixed | Left-out questions beside a message -> marker instead of a missing block |
| UC-003, 005; reload on the details | Pass | Back without an entry below goes to `screen=run` |
| UC-004 | Pass | - |
| UC-006 | Pass | - |
| UC-007, 009, refusals | Pass | - |
| UC-008, phone, window of another node, run of another node, Windows | Fixed | `isEmbeddedWindow` instead of the file rule, because of WSL |
| UC-010, agent, Team, neither, application's agent; native, MCP, Antigravity's eager tools | Fixed | The native resolver did not read the flag |
| UC-011: Send alone; changed, emptied, taken back; another choice and back; several picks; a chat message beside it; replaced form; a stored recommendation that is none of the choices | Fixed | Comparing with the recommendation lost "another choice and back" -> entries of the draft. The parser refuses such a recommendation, so a stored one is not shown at all |
| Peer run (another node runs the agent): replaced; answered on another device; answered there and asked again | Fixed (AR-002) | The rows say whether a message of his follows A's row |
| Overlap, dependencies, inventory | Fixed (AR-003) | Three moves; `check:module-cycles` on stubs: exit 0 |

## Guidance For Implementation

- Reproduction to start from: `None` (behavior change). The running UI reference is the picture to meet.
- `tool-text.md` is copied, not rephrased. A test reads the example calls out of the description and parses them; another checks that no text has a product or screen word (REQ-010).
- Tests to change or add: contract test; `tests/unit/user-action-requests/{request-user-action,tool-visibility}.test.ts`; `runtime-agent-tool-exposure.test.ts` (listed by the agent, by the Team, by neither, application); native resolver and factory tests; MCP catalog
  and host tests; `agy-run-capsule.test.ts`; web `card.spec.ts`, `requests.spec.ts` (each row of DS-006 and of "When a draft ends", with the list before, during and after B's call), `activeContextStore.spec.ts` (an Org's chat with a half-filled form: connection lost and back, before and during Send; the picks, the words and the empty message box are as before), `ToolCallIndicator.spec.ts`, `toolCardPresentation.spec.ts`, `UserMessage.spec.ts`, `MobileActivityDetail.spec.ts`, `MobileRunScreen.spec.ts`; e2e `mobile-request-cases.mjs`.
- The live check (`request-user-action-live.e2e.test.ts`): its agent lists the tool; one agent without it has neither tool nor note; the cases of AC-009 and AC-014 (recommendation on at least 9 of 10 questions); it records how far apart two calls of one turn arrive. Use the
  runtimes the user is signed in to on this Mac (Codex, Claude, Antigravity).
- Not seen in the UI review: a phone's own keyboard and a screen reader. The web validation covers them as far as a simulator or emulator on this Mac allows, above all the cross in a field: it empties the field and the keyboard stays open. What stays
  unproven is reported; the user is not asked to test.
- Committed files name no private application and don't say that something was taken from another product.
