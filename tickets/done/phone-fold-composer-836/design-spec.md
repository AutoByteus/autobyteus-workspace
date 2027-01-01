# Design Spec

All code paths are in `autobyteus-web/` unless they say otherwise.

## Solution And Approval Basis

- Solution revision: SR-013 (2027-01-01): one tap folds with the keyboard open; see "SR-013: what changes" below. The rest (SR-010) is built and released in v1.5.24-beta.6. SR-010 replaces December's design (SR-003/SR-004, in git history); the ARCH-REV-002 pass covered only that one.
- Approved requirements: `requirements-doc.md` (SR-013). Evidence: `investigation-notes.md` (B-01 to B-13).
- Behavior-defining supplement: the Product spec for round 3 (link in the requirements). Its reference code shows the behavior; this design decides the owners.
- User approval of the design: not required.
- Authorities read (2027-01-01): `design-principles.md`, the repository's `DESIGN.md`, and the catalog and layer parts of `TESTING.md`. `design-examples.md` was not needed for this shape.
- Conflicts: none.

## SR-013: What Changes

This section is the whole change for this round. The rest of the document describes the code as it stands.

- **Now:** `onFeedClick` in `composables/agentInput/usePhoneComposerFold.ts` closes the keyboard and returns when the keyboard was showing, so the box needs a second tap.
- **After:** that early return is gone. The same tap blurs the focused text field (the system then closes the keyboard) and folds:

```ts
if (hadSelection || hasTextSelection() || (downAt && Date.now() - downAt > LONG_PRESS_MS)) return;
// One tap puts the keyboard away and folds (DEC-012). Folded or dictating, it only puts the keyboard away.
const active = document.activeElement;
if (active instanceof HTMLElement && isTextField(active)) active.blur();
if (folded.value || options.dictating()) return;
foldedState.value = true;
```

- **Remove** `keyboardWasShowing`, `keyboardOpen` and the separate blur of a field inside the region: nothing else uses them. `keyboardShown` stays for `buttonsAway` (UC-019). Correct the comment above `downAt`.
- **Why it holds:** the draft is on the run's context and the box stays mounted, as with any fold. `buttonsAway` is set only while the box is already folded, so the icon is there at once. The feed gets two size changes, the fold and then the keyboard; `keepLatestInView` handles each, and a reader further up keeps the place. Prove that on the real keyboard.

| File | Change |
| --- | --- |
| `composables/agentInput/usePhoneComposerFold.ts` | As above |
| `composables/mobile/__tests__/usePhoneComposerFold.spec.ts` | The TR-004 case becomes: keyboard showing, one tap folds and the field loses the focus. Add: a request card's field focused with the keyboard up, one tap folds; already folded, or dictating, with the keyboard up, the tap only blurs; a second tap changes nothing. The Android Back and under-100-px cases stay |
| `docs/remote_access.md:69` | The two sentences about the first tap become the one-tap rule (delivery's docs sync checks it) |

- **Left alone:** every other file, above all the form, the icon, the dot and Stop ("That was perfect").
- **Task size: Small. Architectural risk: Low.** One rule in its one owner, behind the phone gate; no contract, data, or other screen. Return a Design Impact when the latest message or the reader's place jumps because of the two size changes, or when a fold during the closing keyboard leaves the icon in the wrong place.
- **Walk:** UC-017 from the box and from a card: pass. UC-018 (dictating): the tap never folds, pass. UC-019 (folded, typing in a card): the tap closes the keyboard and the icon returns when it has gone, pass. UC-003: the guards come before this rule, pass. UC-021: untouched, pass.

## Current-State Read

- Every phone run is an `AgentEventMonitor` inside `MobileRunTargetView` (B-01, B-06). The monitor holds the feed and the box region, and is shared with the desktop.
- The run's `AgentContext` owns the draft, so a hidden box loses nothing.
- Four owners this change needs exist already: the Stop rule (B-02), the soft keyboard's measure (B-03), "is this a text field" (B-04), and "at the latest message" with the scroll to it (B-05).

## Task Size And Architectural Risk

- SR-013 alone: Small / Low (above). The first round:
- **`task_size`: Medium.** Three new files and about ten modified ones, inside existing owners.
- **`architectural_risk`: Low.** No contract, stored data, security, concurrency or deployment change. All new behavior is behind the phone gate and reaches one screen. December's High came from the keyboard setting on every `/mobile` screen; that is dropped. The behavior was proved on the real keyboard (SR-008).
- **Escalation trigger:** return a Design Impact when the Android app's page is not resized by the keyboard (against B-07), when the iOS Simulator does not open the keyboard on the icon's tap, or when the desktop or the node desktop's keyboard must change behavior.

## Intended Change

On a phone's run screen, a plain tap on the conversation hides the box region and shows a keyboard icon in the corner. The icon brings the region back with its field focused.

## Change Scope

- **In:** the files in the mapping below.
- **Left alone:** the form (`AgentUserInputForm`, `AgentUserInputTextArea`, `ContextFilePathInputArea`; DEC-004), `MessagePrimaryActionButton`, the native apps, `nuxt.config.ts`, `MobileSettingRowShell.vue`, every other phone screen.
- **Follow-ups:** FU-001 to FU-005.

## Terminology

- **Box region:** the element under the conversation that holds the box and its notices.
- **Fold / unfold:** hide and show the box region on a phone. It stays mounted.
- UI words only; `GLOSSARY.md` does not change.

## Use Cases And Production Paths

| UC | Status | Target path | Spines |
| --- | --- | --- | --- |
| UC-001, 003, 017, 018 | New | tap on the feed → tap rule → fold, close the keyboard, or nothing | DS-001, DS-001L |
| UC-002, 021 | New | icon → unfold, focus, half a second without taps on the region | DS-002 |
| UC-004 | New | folded Stop → composer target's `interrupt` | DS-003, DS-003R |
| UC-005 | New | the draft on the context → dot and spoken name | DS-001 (its end) |
| UC-019 | New | the keyboard shows while a text field in the feed has the focus → the folded buttons step aside | DS-004 |
| UC-020 | New | the feed's size changes → the feed keeps its latest message in view; the page is resized by the keyboard | DS-005 |
| UC-022, and another run | New | not-delivered notice, run change, no longer a phone size, no box → unfolded | DS-006 |
| UC-007, 008, 009 | Preserved | no file of the form changes; the gate `phone runtime and phone size and a box exists` | DS-001 gate |
| UC-023 | Passing through | `useKeyboardHeight` gives `MobileDesktopViewer` the same answers | — |

## Task Design Health Assessment

- Posture: feature. Root cause: no design issue found in the product for this scope. Refactor needed now: no, beyond making three existing rules readable by a second user.
- **Structural triggers**

| Trigger | Where | Response |
| --- | --- | --- |
| Ownership overlap | The Product reference decides five things again that have an owner: the folded Stop, the keyboard's measure, the text field test, "at the latest" with its scroll, and the three dictation states | Each uses its owner; see the overlap check |
| Behavior by absence | "Has a box" would be read from a missing element | `hasComposer` is computed once in the monitor and drives both the template and the fold |
| Hidden dependency | The reference's detector keeps module state and listens from import on | The measure lives in the component's instance |
| Size | `AgentConversationFeed.vue` has 512 lines | The size observer is its own file; the feed gains only its prop, import and call, and does not grow past that |

- **Deviation (encapsulation):** the fold focuses the box's field through the region's `textarea`, not through a method of the form. Reason: the form must stay without a diff (DEC-004). It is safe because the region holds exactly one `textarea`; a test asserts that.

## Data Contract And Persisted Data

Not affected. The fold is state of the open screen; nothing is stored or exchanged.

## Data-Flow Spines

| Spine | Scope | UC | Attached at | Owner |
| --- | --- | --- | --- | --- |
| DS-001 | Primary | 001, 003, 005, 017, 018 | — | `usePhoneComposerFold` |
| DS-001L | Bounded local | 001, 003, 017, 018 | DS-001 at the fold owner | `usePhoneComposerFold` |
| DS-002 | Primary | 002, 021 | — | `usePhoneComposerFold` |
| DS-003 | Primary | 004 | — | the composer target |
| DS-003R | Return/event | 004 | DS-003 at the composer target | `runInterrupt` (existing) |
| DS-004 | Return/event | 019 | DS-001 at the fold owner | `usePhoneComposerFold` |
| DS-005 | Primary | 020 | — | `AgentConversationFeed` |
| DS-006 | Return/event | 022, 009 | DS-001 at the fold owner | `usePhoneComposerFold` |

- **DS-001:** `tap on the feed -> AgentEventMonitor (binds pointerdown and click) -> usePhoneComposerFold (gate, tap rule) -> folded -> the monitor hides the region, pads the feed's end -> PhoneFoldedComposer (icon, dot, Stop)`
- **DS-001L:** `pointerdown: note the time, a selection -> click: no phone or no box? leave -> on something that acts on a tap? leave -> keep the tap (preventDefault) -> selection or long press (over 500 ms)? leave -> a text field focused? blur it -> already folded or dictating? leave -> fold`
- **DS-002:** `icon -> PhoneFoldedComposer emits unfold -> usePhoneComposerFold.unfold: show the region's element, folded = false, focus the field, all in the tap -> the system opens the keyboard -> DS-005`. For 500 ms the region takes no tap and a press on the monitor does not move the focus.
- **DS-003:** `Stop -> PhoneFoldedComposer -> composer target.interrupt() -> activeContextStore.interruptGeneration() -> runInterrupt`. **DS-003R:** `interruptPending or the run's status changes -> resolveRunStopAction -> "stopping", then no Stop`.
- **DS-004:** `the soft keyboard comes or goes -> useKeyboardShown -> the fold owner: folded and a text field focused? -> the folded buttons are away until the keyboard has gone`.
- **DS-005:** `the region or the keyboard changes the room -> the feed's element changes size -> useSizeChange -> AgentConversationFeed: at the latest? scroll to the latest : read the position again`. A scroll event that comes before the size change was handled does not change "at the latest". The keyboard changes the page's room through `useKeyboardResizesContent` in Chrome, and through the app's own insets in the Android app (B-07).
- **DS-006:** `another run | a not-delivered notice | no box | no phone size -> folded = false`.

## Ownership Map

```text
usePhoneComposerFold (composables/agentInput/usePhoneComposerFold.ts; planned)
- Decides: whether the fold applies (phone runtime, and the screen's shorter side or the window under 600 px); which
  taps fold; what a tap does with the keyboard open; when the folded buttons step aside; when the box opens by itself
- Holds: folded, buttonsAway, settling; what was true at the last pointerdown
- Starts: a window resize listener (phone size); the 500 ms settling timer. Both end with the component
- Publishes to: none; returns state and handlers to its host
- Used by: DS-001, 001L, 002, 004, 006
- Does not own: the keyboard's measure (useKeyboardHeight.ts), the text field test (utils/textField.ts), dictation
  (voiceInputStore), whether a box exists (the monitor), the draft (AgentContext)

PhoneFoldedComposer (components/agentInput/PhoneFoldedComposer.vue; planned)
- Decides: how the two buttons look and are spoken
- Holds, creates, starts: none
- Publishes to: emits unfold; calls the composer target's interrupt
- Used by: DS-001, 002, 003
- Does not own: the Stop rule and the waiting rule (agentPrimaryAction)

AgentEventMonitor (components/workspace/agent/AgentEventMonitor.vue; modified)
- Decides: Now: whether the box region shows (:45-52). After: the same, as `hasComposer`
- Holds: Now: filePreviewStatus, builderStore. After: also the region's element and id
- Used by: DS-001, 002
- Does not own: any fold rule

AgentConversationFeed (components/workspace/agent/AgentConversationFeed.vue; modified)
- Decides: Now: at the latest, and the scroll to it, after updates. After: also when its own size changes, if its host asks
- Used by: DS-005

useKeyboardHeight.ts (composables/mobile; modified)
- Decides: Now: what the keyboard takes while one field has the focus. After: also whether a keyboard shows at all
- Used by: DS-001L, DS-004; UC-023

agentPrimaryAction (services/runSubmission/agentPrimaryAction.ts; modified)
- Decides: Now: the box's main action; whether a draft can be sent. After: also, from the same code, the run's Stop
  alone, and whether anything waits
- Used by: DS-003, 003R, DS-001 (the dot)

voiceInputStore (stores/voiceInputStore.ts; modified)
- Decides: After: also `isDictating`, from its own three states
- Used by: DS-001L

MobileRunTargetView (components/mobile/runScreen/MobileRunTargetView.vue; modified)
- Starts: After: the viewport setting while the run screen is open (useKeyboardResizesContent)
- Used by: DS-005
```

## Ownership Overlap Check

**Pass 1**

| Item | Owners | Verdict | What changes |
| --- | --- | --- | --- |
| A working run's Stop | `agentPrimaryAction.ts:29-33`; the reference's `stopKind` | One owner: `agentPrimaryAction` | `resolveRunStopAction` is extracted; both use it |
| Anything waiting in the box | `hasSendableDraft` (`agentPrimaryAction.ts:59`); the reference's `waiting` | Two rules, one module. `hasSendableDraft` leaves files out on purpose (its comment); the dot counts them. Letting files be sent alone would change only the first | `hasUnsentInput` beside it |
| The keyboard shows | `useKeyboardHeight.ts:10-32`; the reference's detector | One owner: `useKeyboardHeight.ts`, with its 100 px | `useKeyboardShown` in that file, from the same measure |
| Is this a text field | `useMobileKeyboardScrollRestore.ts:13-20`; the reference's `isTextField` | One owner | Moved to `utils/textField.ts`; both import it |
| At the latest, and the scroll to it | `AgentConversationFeed.vue` (`shouldStickToBottom`, `scrollToBottom`); the reference's `useStayAtLatest` | One owner: the feed. A write from outside would pass the gate that keeps its scrolls from loading earlier pages | The feed reacts to its own size change |
| Dictation is going on | The store's three states, combined by seven readers and by the reference | One owner: the store | `isDictating`. The fold uses it; the seven readers are FU-005 |
| Half a second without taps | `userActionFormStore.ts:60-64`; the fold's settling | Separate. The store's starts when a form arrives and is read by the card; the fold's starts when the person unfolds the box. Giving a new card a longer pause would not touch the box | — |
| A field kept above the keyboard | `useFieldAboveKeyboard.ts`; the feed's stay at the latest | Separate. One holds a card's focused field, the other the feed's end. With both, the field wins, because it scrolls one frame later (B-08) | The feed scrolls directly in the size change, not in a later frame |
| A box exists | The template's conditions; the reference's `hasComposer` | One owner: the monitor | The template uses `hasComposer` |

**Pass 2:** nothing new. Each "separate" verdict names a change that touches only one owner. Settled.

## Boundaries And Dependencies

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `AgentEventMonitor.vue` | `usePhoneComposerFold.ts`, `PhoneFoldedComposer.vue`, `useComposerTarget.ts`, `voiceInputStore.ts` | DS-001, 002, 006 | Allowed |
| `usePhoneComposerFold.ts` | `composables/mobile/useKeyboardHeight.ts`, `utils/textField.ts`, `vue` | DS-001L, 004 | Allowed |
| `useMobileKeyboardScrollRestore.ts` | `utils/textField.ts` | its own rule | Allowed |
| `PhoneFoldedComposer.vue` | `useComposerTarget.ts`, `agentPrimaryAction.ts`, `MessagePrimaryActionButton.vue`, `useLocalization.ts`, `@iconify/vue` | DS-001, 003 | Allowed |
| `AgentConversationFeed.vue` | `composables/useSizeChange.ts` | DS-005 | Allowed |
| `MobileRunTargetView.vue` | `composables/mobile/useKeyboardResizesContent.ts` | DS-005 | Allowed |
| `usePhoneComposerFold.ts` | any store, component or runtime flag | — | Forbidden: its host passes them in |
| `PhoneFoldedComposer.vue` | `activeContextStore` for Stop | — | Forbidden: use the composer target |
| Monitor or fold | the feed's `scrollTop`, or `.conv-feed` | — | Forbidden: the feed owns its scroll |

## Interfaces

| Interface | Notes |
| --- | --- |
| `usePhoneComposerFold({ phoneRuntime: boolean, hasComposer: Ref<boolean>, runId: () => string, notDelivered: () => unknown, dictating: () => boolean, region: Ref<HTMLElement \| null>, field: () => HTMLTextAreaElement \| null })` returns `{ available, folded, buttonsAway, settling, onFeedPointerDown, onFeedClick, onMouseDown, unfold }` | `folded` is true only while the fold applies and a box exists |
| `useKeyboardShown(): Readonly<Ref<boolean>>` | Whether the soft keyboard takes at least `KEYBOARD_LEAST_PX`, whatever has the focus. Both functions of the file share one measure of the tallest window per width |
| `resolveRunStopAction({ status, interruptPending }): 'interrupt' \| 'stopping' \| null` | `resolveAgentPrimaryAction` answers `stopping` for `'stopping'`, and `interrupt` for `'interrupt'` without a draft, as today |
| `hasUnsentInput({ requirement, contextFilePaths, requestedSkillNames }): boolean` | Text other than spaces, files or skill tags |
| `isTextField(element: Element \| null): boolean` | Moved, unchanged |
| `useSizeChange(element: Ref<HTMLElement \| null>, enabled: () => boolean, changed: () => void)` returns `{ pending: () => boolean }` | A `ResizeObserver` that lives with the component; `changed` runs directly in the observer. `pending()` is true while the element's height is no longer the one handled last; always false when not enabled |
| `AgentConversationFeed` prop `keepLatestInView?: boolean` (default `false`) | The monitor passes the fold's `available` |
| `PhoneFoldedComposer` prop `controls: string`, event `unfold` | The region's id |

## Target File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `composables/agentInput/usePhoneComposerFold.ts` | Add | All fold rules |
| `components/agentInput/PhoneFoldedComposer.vue` | Add | The corner buttons |
| `composables/useSizeChange.ts` | Add | One element's size changes |
| `utils/textField.ts` | Add (moved code) | The text field test |
| `components/workspace/agent/AgentEventMonitor.vue` | Modify | `hasComposer`; the region's `v-show`, ref, id and settling class; feed handlers; folded class; renders the buttons. `position: relative` only with the phone layout |
| `components/workspace/agent/AgentConversationFeed.vue` | Modify | The prop and the size change |
| `components/mobile/runScreen/MobileRunTargetView.vue` | Modify | `useKeyboardResizesContent()` |
| `composables/mobile/useKeyboardResizesContent.ts` | Modify | Its comment names both screens |
| `composables/mobile/useKeyboardHeight.ts` | Modify | `useKeyboardShown`, shared measure |
| `composables/mobile/useMobileKeyboardScrollRestore.ts` | Modify | Imports `isTextField` |
| `services/runSubmission/agentPrimaryAction.ts` | Modify | The two rules |
| `stores/voiceInputStore.ts` | Modify | `isDictating` |
| `assets/css/phone-conversation.css` | Modify | 3.75rem at the feed's end while folded (60 px at Standard; it grows with the Text size, as the buttons do); the phone layout is the containing block |
| `localization/messages/en/agents.ts`, `zh-CN/agents.ts` | Modify | Two spoken names |
| The form's three files, `MessagePrimaryActionButton.vue`, `useComposerTarget.ts`, `AgentContext.ts`, `MobileDesktopViewer.vue`, `useFieldAboveKeyboard.ts`, `runInterrupt.ts` | Keep | On a spine, unchanged |

Folders follow the existing layout. No pattern beyond composables is applied.

## Removal Plan

- `resolveAgentPrimaryAction`'s own Running test is replaced by `resolveRunStopAction`.
- The private `isTextField` in `useMobileKeyboardScrollRestore.ts` is replaced by `utils/textField.ts`.
- No dead code found in the touched files (each export has a product user).
- Compatibility kept: none. Rejected: adding a `focus()` method to the form (DEC-004), and the whole-page keyboard setting of December.

## Shapes To Follow

```ts
// agentPrimaryAction.ts: one Stop rule
const stop = resolveRunStopAction(input);
if (stop === 'stopping') return { kind: 'stopping', enabled: false };
if (stop === 'interrupt' && !input.hasDraft) return { kind: 'interrupt', enabled: true };

// AgentConversationFeed.vue: the feed keeps its own end in view
const room = useSizeChange(conversationScrollContainer, () => props.keepLatestInView,
  () => { if (shouldStickToBottom.value) scrollToBottom(); else updatePinnedStateFromScrollPosition(); });
// handleConversationScroll: a scroll event can come after the room changed and before the observer's turn. Measured then,
// a feed at its latest would count as read further up.
if (!room.pending()) updatePinnedStateFromScrollPosition(el);

// usePhoneComposerFold.ts: everything inside the tap, or iOS opens no keyboard
const unfold = () => { region.style.display = ''; foldedState.value = false; settle(); field()?.focus(); };
```

- Judge a tap by `event.composedPath()` up to the feed, not by `event.target`'s parents: a request card redraws its choice before the click is judged.
- The list of things that act on a tap is the reference's, with `[data-user-action-request]` (a request card, answered ones too).

## Change Sequence

1. `agentPrimaryAction.ts`, `textField.ts`, `useKeyboardShown`, `isDictating`, each with its tests; existing tests stay green.
2. `useSizeChange` and the feed.
3. `usePhoneComposerFold` and `PhoneFoldedComposer`, ported from `codex/phone-fold-composer-836-december` and changed to this design.
4. The monitor, `MobileRunTargetView`, styles and words.
5. Proof on the `/mobile` build, then the emulator and the Simulator.

## Tradeoffs And Risks

- `keepLatestInView` is a prop, not the feed's default, so the desktop stays as it is. The same covered last line can happen on the desktop with a growing box; nobody has reported it.
- A pinch-zoomed page also shows a smaller window. The keyboard answer is used only together with a focused text field, so reading while zoomed folds as usual.
- On an Android tablet the run screen also resizes for the keyboard, without the fold: its header stays.
- A real iPhone stays unproved until the founder's check (DEC-007).

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001, 003 | Pass |
| UC-017, with Android's Back | Pass: a tap folds whatever the keyboard does (SR-013) |
| UC-002 on iOS | Pass: shown and focused inside the tap |
| UC-004 with a waiting draft | Fixed: today's rule answers Send there, so the Stop rule had to be its own function |
| UC-005, 018, 021 | Pass |
| UC-019 | Fixed: `useKeyboardHeight` answers only for a focused field, and a tap on the card's Send moves the focus first. The buttons would come back under the finger, so `useKeyboardShown` does not ask for the focus |
| UC-020 with a request card's field focused | Pass: the field's scroll comes one frame after the feed's (B-08) |
| UC-020 when the box grows by one line | Fixed: the feed's check after updates ignores up to 40 px, so the size change scrolls directly |
| UC-020 when the box grows for the recording line | Fixed (SR-010): Product measured that a scroll event can arrive between the growth and the observer, and the feed's own scroll handler would then give up "at the latest". `pending()` guards it |
| UC-022, another run, rotation | Pass |
| UC-007 to UC-009, 023 | Pass: gate, no diff in the form, the same answers for the node desktop |
| Ownership, dependencies, inventory | Pass: two passes settled; every dependency is on a spine; every file in the area is listed |

## Guidance For Implementation

- **SR-013 starts from:** branch `codex/phone-fold-one-tap-836`, worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-one-tap-836`, on `origin/personal` d8564b8bde. The next line was for the first round.
- **Start from:** branch `codex/phone-fold-composer-836` (on `origin/personal` b48cd48868). Port from `codex/phone-fold-composer-836-december`; do not merge it. Reinstall dependencies first: the worktree still has December's.
- **Words:** `agents.composerFold.open` = "Open the message box" / "打开消息框"; `agents.composerFold.openWithDraft` = "Open the message box. Your draft is waiting." / "打开消息框。你的草稿还在。".
- **Look:** the Product spec's sizes, places and colors. The icon is `ph:keyboard`.
- **Tests:** the phone's fold belongs to the test group `phone` (`components/workspace/agent/__tests__/phone/`, `composables/mobile/__tests__/`); evaluate each touched group as `TESTING.md` asks. Phone probe cases take the IDs `MSP-836-<n>`.
- **Scripts that show the steps:** Product's `round-3/sweep.mjs` and `round-3/android-walk.mjs`, and my `evidence/product-round-3-final/touch-check.mjs`. Chrome moves a finger tap to a control within a few millimetres, so tap well away from cards when a fold is expected.
- **Android walk:** run it in Chrome and in the Android app (AC-004, AC-017); Product ran it only in Chrome. Use your own emulator. On a fresh one, Chrome's "ad privacy" page covers the chat after the start and makes the first step fail; close it first.
- **Release:** one beta after the merge, by the delivery engineer (REQ-REL-001). Nothing else without the founder's word.
