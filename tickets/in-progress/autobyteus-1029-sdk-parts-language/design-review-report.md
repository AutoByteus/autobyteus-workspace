# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1. Trigger: initial package, commit `ec41497703`
- Prior Review Round Reviewed: none. Latest Authoritative Round: 1
- Current-State Evidence Basis: all files the design touches, read in full; the SDK's import graph; the chat of this commit run in Chrome: `evidence/architecture-review-round-1.txt` (called "Evidence" below)

Paths without a package are in `autobyteus-application-frontend-sdk/src/`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: new public members of the published SDK; the chat's model keeps facts in place of words
- Independent Architecture Review required: `Yes`. Design approval by the user: `Not required`
- Correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved intent: the chat, the viewer and the startup screen are in the page's language, English or Simplified Chinese, and change with it in place. An application can give another language and change its own chat texts.
- Scope guardrail confirmed: yes. Texts the node, a runtime, a model or the agent sends stay as sent; the node's sentence under "Agent runtime changed" is FU-001; no release.
- Findings traceable to approved IDs: `Yes`
- Remaining material ambiguity: none. Use cases missing from the design: none.

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Fail | Pass | DS-001 leaves out words written outside the part's files | Confirmed | AR-001 |
| UC-002 | New | Pass | Pass | Pass: the viewer shows end reasons as codes, never an error's text | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Fail | Pass | DS-002 keeps the scroll offset, not the place in the text | Confirmed | AR-002 |
| UC-005 | New | Pass | Pass | Pass | Confirmed | None |
| UC-006 | New | Pass | Pass | Pass | Confirmed | None |
| UC-007 | New | Pass | Pass | Pass | Confirmed | None |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

`N/A`: the package has no supplements.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Feature | None |
| Root cause explicit | Pass | The chat stores finished words. Confirmed in `agent-chat-model.ts`, `agent-chat-switch.ts`, `model-picker.ts` | None |
| Refactor decision explicit | Pass | `Yes`, facts in place of words | None |
| Decision supported | Pass | It is the right correction; `loadError` and `PickerState.error` are not part of it yet | AR-001 |

## Data Contract Verdict

| Contract | Meaning, Writer, Reader | Lifecycle | Flows Walked, Example | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- |
| `language` option | Pass | Pass: the part stops only its own listening | Pass | Pass | Pass |
| `setTexts`, `AgentChatTexts` | Pass: not given, `undefined` and given are told apart, and stated | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

`N/A`: nothing is stored.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Naming | One Owner Per Node, Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass: the failure is drawn before the language is dropped | Pass | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Chat and viewer handles | Pass | Pass: tables and `languageFor` are not exported | Pass | Pass | |
| The client's language | Pass | Pass: `WeakMap`, as `offerVoiceInput` | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Language beside the client | Pass | Pass | N/A | Pass | |
| Tag rule | Pass | Pass | Pass | Pass | The published SDK cannot import the web |
| Chinese words | Pass | Pass | Pass | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| The page's language now | Language source; parts | One owner | Pass | None |
| Tag to `en` / `zh-CN` | Web; SDK | Separate | Pass: a language added to one does not add it to the other | None |
| The application's own texts | Options; view | One owner after mount | Pass | None |
| The failed-turn card's words | Web; SDK | Separate | Pass: shipped separately | None |

## Dependency Graph Verdict

Module graph: TypeScript parser over `src`, type imports included, 46 files. No cycle today, and none with the planned imports (Evidence 1).

The planned graph is explicit: except for one edge and one type (AR-003).

| Common Dependency Break | Adds Or Extends It? | Evidence | Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | Evidence 1 | — | Pass |
| Edge back against a spine | No | — | — | Pass |
| Shared module depending on a feature | No | `shown-language.ts` imports nothing | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | The current table is an argument | — | Pass |
| Unused or missing edge | A needed edge is not listed | AR-003 | Name it | Low |

## Interface Boundary Verdict

| Interface | Subject | Singular | Generic Risk | Verdict |
| --- | --- | --- | --- | --- |
| `language` on both parts | Pass | Pass | Low: startup's own shape | Pass |
| `setTexts` | Pass | Pass | Low | Pass |
| `offerLanguage`, `languageFor` | Pass | Pass | Low | Pass |
| `shownLanguageOf`, `dateLocaleOf` | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

`Pass`: frontend SDK only.

## Reusable Owned Structures And Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `ShownLanguage` and its two functions | Pass | Pass | Pass | |
| Items, step, refusal as facts | Pass | Pass | Pass | Every stored word of the model, the card and the header picker is covered. The two stored *errors* are AR-001 |

Vocabulary: `Pass`; the term goes into `GLOSSARY.md`.

## File Responsibility Mapping And Placement Verdict

`Pass`: one texts file beside each part, the tag rule in its own file, no over-splitting. AR-001's update may add one row.

## Removal / Decommission And Legacy Verdict

`Pass`: `T`, the dictation tables, `defaultErrorDescription`, `ENDS`' texts and `readCopy`'s copy are named with their replacement. No compatibility path.

## Change / Refactor Safety And Example Adequacy Verdict

| Area | Result | Notes |
| --- | --- | --- |
| Sequence | Pass | Facts first with English only, so today's tests guard the step |
| Examples | Pass | Table, application code, three avoided shapes |

## Design Walk Verdict

`Fail` for two walks; the others hold.

- "UC-001: every text of the eight files has a place in the table": true, I found no missing literal in them. But the chat also shows texts written in other SDK files: AR-001.
- "UC-004: chat scrolled up": AR-002.
- Startup, own language, `setTexts` with each key, another conversation, dispose, viewer in control and ended: repeated on the code, `Pass`.

## Material Premise Validation

| Finding | Premise | Trigger And Path | Result |
| --- | --- | --- | --- |
| AR-001 | The node cannot be reached while a chat is shown | The chat has a state and a "Try again" for it; AC-001 lists "not loaded" and "both error kinds". `request` → `unavailable()` → `loadError` | Reachable; run in Chrome |
| AR-002 | The user reads higher up with a step list open, and switches in Settings | A supported button opens the list; AC-004 has the switch while scrolled up; hidden pages keep their layout | Reachable; run in Chrome |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`: two `Medium`, one `Low`.

## Findings

### AR-001 — Some of the reasons shown in the chat are the SDK's own English sentences

- Type: `Design Impact`. Severity: `Medium`. Category 1
- Protects: REQ-001, UC-001, AC-001 ("not loaded", "both error kinds", "failed-turn card with each refusal", "picker": no English word of the SDK's own). Scope: `Within Approved Scope`: the guardrail leaves out what the node, a runtime, a model or the agent sends; nobody sent these. Changes approved behavior: `No`
- Problem: the design treats every reason as "sent" and leaves it. When the node cannot be reached, no node sends one: the SDK writes the sentence itself. A Chinese chat would show 无法加载对话 and under it "This AutoByteus has no conversation service, or it could not be reached." The design does not name these texts, and its AC-001 test takes reasons out, so the test would pass too.
- Evidence (Evidence 2, A to D; all with the SDK's own clients and no node):
  - `application-agent-conversation-client.ts:39` `unavailable()`: shown as the load error, in the picker, and as the reason of a refused send. It also reaches a refused stop and "Couldn’t switch: …".
  - `application-agent-connection.ts:77`, `:158`, `:194`, `:214` to `:237`: "The application agent connection transport failed." and "Application agent input was rejected.": shown as the reason of a refused send.
  - They are kept as finished text too: `loadError`, `PickerState.error`, the error item's `message`, `Outcome.reason`.
- Required update, in the design:
  1. List the SDK's own sentences that can reach the chat, with their Chinese.
  2. Say how the chat tells such an error from a sent one, and who decides that. The text must not be the sign. `ApplicationAgentConnectionError` has a code. `unavailable()` has `code: null`, the same as a node's answer without a code, so it needs a sign of its own.
  3. Keep the fact in the four places above, and choose the sentence when drawing.
  4. Say which `message` an application's `describeError` gets for these errors, since many applications will show it as the reason.
  5. The errors' own `message` stays English: applications read it today (UC-008).
  6. AC-001's test makes these errors with the SDK's own clients, and does not take them out as "sent".
- Recommended recipient: Solution Designer

### AR-002 — The same scroll offset is not the same reading position

- Type: `Design Impact`. Severity: `Medium`. Category 11
- Protects: REQ-003, UC-004, AC-004 ("typed text, conversation and reading position are the same"). Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: a language switch is the first redraw that changes the length of texts *above* what the user reads. The design keeps `scrollTop` in pixels, so when those texts take more or fewer lines, the text under the user's eyes moves.
- Evidence (Evidence 3 and 4), first visible item before and after:
  - Wide page, step words that take several lines in English and one in Chinese: 54 px for one open step list above, 280 px for five.
  - 320 px wide, ordinary step words and failed-turn cards: 43 px with nothing opened, 302 px with five lists open.
  - Wide page, ordinary step words: 0 to 2 px. So most switches look right, and a check with short invented words would miss it.
- Required update: on a language change and in `setTexts`, when the chat is not at its end, `drawTexts` keeps the first visible entry of the log where it is: remember it and its distance from the top, draw, set `scrollTop` from its new place. The view does all of this inside `drawTexts`; the items are the same before and after, so an entry's place in the list finds it again. `draw` keeps its rules for other redraws. The browser check for AC-004 has an open step list above, with words that wrap in one language only.
- Recommended recipient: Solution Designer

### AR-003 — Two dependencies are not written down

- Type: `Design Impact` (writing). Severity: `Low`. Category 6
- Protects: REQ-001 (UC-001). Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: (a) The file mapping gives `agent-chat.ts` the default `describeError` "from the table", but the Dependency Rules let only "files that draw" import a texts file, and the ownership map says `mountAgentChat` does not own words. (b) `Outcome` is typed today as `keyof typeof T.refusal`. `T` goes, and the design does not say where its list of outcomes lives. Taken from the new table again, a fact in `conversation-actions.ts` would be defined by words, which the "facts only" rule forbids.
- Required update: name the edge `agent-chat.ts → agent-chat-texts.ts` (or give the default to the view), and write `Outcome` as its own list, which the table's `refusal` then has to cover.
- Recommended recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 8 | AR-001 |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 9.5 | AR-003 |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 8 | AR-002 |

Overall: 9.6. Lowest: 8.

## Classification

`Design Impact`. No approved behavior changes; no new approval is needed.

## Recommended Recipient

`/solution_designer`

## Residual Risks And Suggestions (Not Findings)

- **`dateLocaleOf`.** Compare the browser tag's own language (the part before the hyphen) with the shown one. `shownLanguageOf(navigator.language)` would count a French browser as `en` and give French dates in an English chat. A test with browser `fr` shows it.
- **`lang` on the whole panel** also marks the agent's replies and the application's own texts as Chinese, so a screen reader reads English replies with a Chinese voice. Setting `lang=""` (unknown) on those would avoid it.
- **Guide, AC-011.** Say that lines the application added with `addNote` keep their words, and that an application whose only own words are `describeStep` / `describeError` calls `setTexts({})` after a switch, since its listener may run after the chat's.
- `describeError` accepts only `"send"` and `"turn"`; a `"stop"` error is worded from the table and never passed to it. One sentence in the design would settle it.
- Not run by anyone yet: a built node, the desktop app and a phone. That is API/E2E's work.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.6; category 1: 8 (AR-001); category 11: 8 (AR-002); category 6: 9.5 (AR-003)
- Notes: the direction holds: facts in the model, one table per part, the public shape and the redraw in place. The updates add to it and change none of it.
