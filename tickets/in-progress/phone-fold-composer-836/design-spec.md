# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-004` (ARCH-REV-001 AR-001…003 resolved)
- **Approved requirements:** `requirements-doc.md` (Approved, SR-002/SR-003). Approval:
  - the founder confirmed the behavior;
  - he delegated the round-2 approval to the Solution Designer's validation, in his words (SR-002).
- **Behavior-defining supplement:** the Product UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md`, with VIS-001…011. Approved 2026-12-14; design repository `personal` @ 315a48e2; source pin b8485fcf1b. Its TR-001…010 and Implementation Fidelity Boundary are normative.
- User approval of the design: `Not required`.
- Design status: `Ready`.
- Investigation notes: `investigation-notes.md` (S-01…S-08, A-01…A-09).
- **Authorities read (2026-12-14):**
  - `references/design-principles.md` (updated);
  - `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/DESIGN.md` (re-read; rules 11–13);
  - `references/design-examples.md`, not needed for this shape.
- Conflicts or discrepancies: none.

## Current-State Read

- **The phone run screen:** `MobileRunTargetView` mounts `AgentEventMonitor` for every phone run (A-09). `AgentEventMonitor` is the conversation feed, status lines, and the composer region with its slot and `AgentUserInputForm` (`AgentEventMonitor.vue:1-54`). It is shared with the desktop, and `phoneConversation = isMobileRemoteAccessRuntime()` (`:117`).
- **The draft:** the run's `AgentContext` owns the draft (`requirement`, `contextFilePaths`, `requestedSkillNames`), so hiding the box loses nothing (S-05, A-04).
- **Stop:** `resolveAgentPrimaryAction` decides the primary action (send / interrupt / stopping) (A-02). The text area renders it and calls `target.interrupt()` (A-03).
- **The keyboard:** the phone pages are their own build (`isMobileWebBuild`), with Nuxt's default viewport (A-05). In Android Chrome the default keyboard mode pans the page, which causes the blank screen (Product round 2 evidence).
- **The setting rows:** `MobileSettingRowShell` caps the value at 55% and lets the label break inside a word inside the feed (A-07, VIS-009/010).

## Task Size And Architectural Risk (Mandatory)

- **Task size:** `Medium`. Two new files (a composable and a component), six modified files and tests, inside the existing phone-UI and composer owners.
- **Architectural risk:** `High`.
  - The keyboard viewport rule changes how **every** `/mobile` screen meets the on-screen keyboard. That screen-wide blast radius runs across three engines: Android Chrome, the Android app's WebView, and the iOS app's WKWebView.
  - Two of those (U-002) are unverified, and iOS keyboard focus is proved only in the Simulator.
  - The setting-row change passes through five phone surfaces (UC-010).
  - No contract, persistence or security change.
- **Escalation trigger:** if a keyboard-taking screen (UC-002, UC-011…016) misses its outcome in Chrome or the Android app (header lost, content jumping, a field hidden by the keyboard, node-desktop taps off target after the refit), implementation stops and returns a `Design Impact` with screenshots. **The fallbacks are decided here.** The Solution Designer picks one with the evidence, and none is coded speculatively:
  - **F-1, scope the setting to the run screen.** The fold host's run screen sets `interactive-widget=resizes-content` while it is mounted and restores the default when it leaves; the static head keeps the default. Use it when a non-run screen gets worse and the run screen is fine.
  - **F-2, the Android app's own keyboard mode.** `android:windowSoftInputMode="adjustResize"` on `MainActivity` (`autobyteus-android/app/src/main/AndroidManifest.xml`). Use it when Chrome is right but the Android app's WebView ignores the meta.
  - **F-3, a local fix on one screen.** One screen keeps its field in view itself, as `MobileNodeDesktopClipboard.vue:84-95` already does. Use it when one screen's field is hidden and the others are right.
  - **iOS:** the app's WKWebView keeps its own keyboard behavior (Safari ignores the meta). A regression there is a Design Impact with no prepared fallback.

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| A-01 | reference delta | The fold, folded buttons, viewport and row changes; the baseline equals production for the touched shared files | The shape follows the reference, which is traceability only | — |
| A-02, A-03 | `agentPrimaryAction.ts:23-58`; `AgentUserInputTextArea.vue:139-149,318-323`; `useComposerTarget.ts:32-36,78` | One owner of the stop rule and of draft checks; Stop goes through `target.interrupt` | O-1, O-2 (one owner) | — |
| A-04 | `AgentContext.ts:18-30` | Draft fields and `messageNotDelivered` live on the context | The dot reads the context; TR-008 | — |
| A-05 | `nuxt.config.ts:12`; `build-mobile-web.mjs:58-64` | The mobile build has its own config flag | D-5: static viewport for the mobile build | U-002 |
| A-06 | `useMobileSplitLayout.ts` and others | No existing phone-size rule | D-2: a new rule in the fold owner | — |
| A-07 | `MobileSettingRowShell.vue` and its 5 users | Shared row | D-6; UC-010 | — |
| A-09 | `MobileRunTargetView.vue:22-43` | Every phone run uses `AgentEventMonitor` | One integration point | — |

## Intended Change

- **Fold on phones:** a plain tap on the conversation folds the composer region into a corner keyboard button, which brings it back with the field focused. Stop shows while the run works, and a dot shows when input is waiting.
- **Keyboard:** the phone build resizes for the on-screen keyboard.
- **Setting rows:** labels stay whole.

## Change Scope (Mandatory)

- **In scope:**
  - UC-001…006: fold, unfold, no accidental fold, Stop folded, the dot, setting rows;
  - UC-010 (passing through);
  - UC-011…016: the keyboard-taking phone screens, passing through the viewport change (SR-004);
  - AC-001…010;
  - areas: `components/workspace/agent/AgentEventMonitor.vue`, the new `composables/agentInput/usePhoneComposerFold.ts`, the new `components/agentInput/PhoneFoldedComposer.vue`, `services/runSubmission/agentPrimaryAction.ts`, `nuxt.config.ts` (mobile build viewport), `components/mobile/MobileSettingRowShell.vue`, `assets/css/phone-conversation.css`, `localization/messages/{en,zh-CN}/agents.ts`, and their tests.
- **Derived consumers:**
  - `resolveAgentPrimaryAction`'s Running branch now delegates to `resolveRunStopAction`; its result is unchanged, and the text area is unchanged (AC-009);
  - `MobileSettingRowShell`'s five users (UC-010) get the new row layout.
- **Deliberately left alone:**
  - the composer form (`AgentUserInputForm`, `AgentUserInputTextArea`, `ContextFilePathInputArea`, placeholder copy): DEC-004, the founder;
  - the desktop composer;
  - `MobileRunTargetView` and `useMobileSplitLayout`;
  - the native Android and iOS shells (no `windowSoftInputMode` change unless U-002 forces a `Design Impact`);
  - Stop's disabled-while-stopping state (the Product spec's open note; today's behavior).
- **Follow-ups:** FU-001 (attachments for runs on another node, if the founder wants it; he was offered it 2026-12-14 and has not asked); FU-002 (`ToolCallRejectionModal.vue` imported by nothing).

## Terminology

- **Composer region:** the area under the conversation that holds the box (`AgentEventMonitor`'s `composerContext` slot, the notices, and the `composer` slot or `AgentUserInputForm`).
- **Fold / unfold:** hide and show the composer region on a phone. It stays mounted.
- **On-screen keyboard showing:** the composer field has focus and `visualViewport` is reduced by the keyboard.
- No project glossary term is added: these are UI words, not domain words.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current Path (Evidence) | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | New | — | conversation `click` → `usePhoneComposerFold.onConversationClick` → fold → region hidden, `PhoneFoldedComposer` shown | DS-001 |
| UC-002 | New | — | `PhoneFoldedComposer` keyboard button → `unfold()` → region shown and field focused in the same tap | DS-002 |
| UC-003 | New (guard) | — | DS-001's tap rule refuses non-plain taps (TR-002) | DS-001 local |
| UC-004 | New | Stop is only in the text area (A-03) | `PhoneFoldedComposer` → `resolveRunStopAction` → `target.interrupt()` | DS-003 |
| UC-005 | New | — | `PhoneFoldedComposer` → `hasUnsentInput(context)` → dot and spoken name | DS-001 |
| UC-006 | Changed | `MobileSettingRowShell` 55% value cap (A-07) | New row layout plus card-wide picker CSS | DS-004 |
| UC-007 | Preserved | Form as today | Untouched; only its region hides | — |
| UC-008 | Preserved | Desktop | Fold never available off the phone runtime | DS-001 gate |
| UC-009 | Preserved | No box on read-only, app-owned or unreachable runs (A-09) | `hasComposer` false → no fold, no button | DS-001 gate |
| UC-010 | Passing through | 5 row users (A-07) | New row layout | DS-004 |
| Keyboard (AC-007) | Changed | Default viewport (A-05) | Mobile build viewport `interactive-widget=resizes-content` | DS-005 |
| UC-011 pairing paste | Passing through | `MobilePairingBootstrap.vue:74`; pans | Resized: field and button above the keyboard | DS-005 |
| UC-012 New run and its sheets (also from run Settings and Switch model) | Passing through | `MobileRunSetup.vue:10`, `MobileChoiceSheet.vue:21`, `MobileTextSheet.vue:20`; sheets are `fixed inset-0 … justify-end` with `max-h-[85dvh]` (`MobileBottomSheet.vue:6,8`) | Resized: the sheet sits on the keyboard, title and field visible | DS-005 |
| UC-013 application configure | Passing through | `MobileApplicationConfigure.vue:69` | Resized | DS-005 |
| UC-014 Files search | Passing through | `MobileFiles.vue:7` | Resized: bar and field kept, results above the keyboard | DS-005 |
| UC-015 node desktop Control keyboard | Passing through (DEC-006) | `MobileNodeDesktop.vue:5-6` (`fixed inset-0 h-[100dvh]`), `:121-133` (keyboard bridge textarea), `:223-226` (`openKeyboard` focus in the tap), `:261` (`object-fit: contain`); `usePictureZoom.ts:31` (Control keeps the picture fitted; a resize returns to fit) | Resized: the bar stays; the picture refits whole above the keyboard; noVNC maps taps on the refit picture (no code change) | DS-005, DS-007 |
| UC-016 node desktop clipboard paste | Passing through | `MobileNodeDesktopClipboard.vue:84-95` keeps the paste row in view on `resize`/`visualViewport` resize | Unchanged; its handler still fires on the resize | DS-005 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| Product `ui-ux-spec.md` plus `visual-references/` | Normative UI | UC-001…007, TR-001…010, VIS-001…011 | Behavior and look the design realizes | Approved |
| Product `round-2-sweep/sweep.mjs`, `emulator-walk.mjs` | Proof scripts on the reference | AC-001…007 | Implementation adapts them to the production `/mobile` build | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature` (with a small `Behavior Change` for the setting rows).
- Current design issue found: `No` in production. The reference has two second owners, O-1 and O-2, which this design does not carry over.
- **Structural triggers:**
  - **Ownership overlap / derived data (Principles 10, 14):**
    - the folded Stop's Running/interruptPending rule repeats `resolveAgentPrimaryAction:29-31`. **Response:** extract `resolveRunStopAction(status, interruptPending)` in `agentPrimaryAction.ts`; `resolveAgentPrimaryAction` and the folded Stop both use it;
    - "input waiting" (text, files or skill tags) is a new fact beside `hasSendableDraft`. **Response:** `hasUnsentInput(draft)` in the same module, the owner of draft checks; separate from `hasSendableDraft` because its rule differs (files count here, not there: `:52-58`).
  - **Capability-area reuse (Principle 7):**
    - the phone-size rule: searched matchMedia, `screen.width`, innerWidth and 600/768/1024 breakpoints (A-06); no holder. **Decision:** create it inside the fold owner;
    - the viewport: searched `viewport` and `interactive-widget` (A-05); no explicit holder, the Nuxt default applies. **Decision:** the mobile build's `app.head` in `nuxt.config.ts`.
  - **Hidden dependency (Principle 13):** the reference's keyboard detector keeps module-level state and adds listeners at import. **Response:** the detector lives in the composable instance, with listeners added on mount and removed on unmount.
  - **Behavior by absence (Principle 8):** "has a box" is decided once (`hasComposer`) and used by both the template's `v-if` and the fold, not inferred from a missing element.
  - **Ruled out:**
    - data contract and persisted data: nothing stored or exchanged;
    - empty indirection: `PhoneFoldedComposer` owns presentation plus the stop call, and the composable owns the fold rules; neither only forwards.
- **Deviation (Principle 13 / encapsulation, AR-003):** the fold owner reaches the box's text field through the DOM (`region.querySelector('textarea')`), not through an API of `AgentUserInputTextArea`.
  - Reason: DEC-004 keeps the form's components byte-unchanged. Adding a `focus()` expose and a ref chain through `AgentUserInputForm` would change two form files to serve one call.
  - Why it causes no problem the practice prevents: the region holds exactly one textarea: `AgentUserInputTextArea.vue:14`. `ContextFilePathInputArea.vue:9` is an `<input>`, and the notices have none. The `composer` slot has no users (git grep), and the phone passes no slots (`MobileRunTargetView.vue:27-43`). The only coupling is "the box's field is the region's textarea".
  - The guarding test: `AgentEventMonitor` tests assert that the region contains exactly one textarea for each composer variant and that `unfold` focuses it. A future second textarea in the region fails that test.
- Root cause: `No Design Issue Found` (feature).
- Refactor needed now: `No`, beyond extracting `resolveRunStopAction` (part of this change).

## Data Contract

`Not Affected`: the fold state is screen-local UI state. Nothing is stored, and no shape crosses a boundary. The viewport meta is page configuration, not data.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, 003, 005, 008, 009 | - | tap on the conversation | region hidden, folded buttons shown | `usePhoneComposerFold` (instance in `AgentEventMonitor`) | Fold |
| DS-001L | Bounded local | UC-001, 003 | DS-001 at `usePhoneComposerFold.onConversationClick` | pointerdown and click | fold / close keyboard / ignore | `usePhoneComposerFold` | The tap rule (TR-001, 002, 004) |
| DS-002 | Primary | UC-002 | - | keyboard button tap | region shown, field focused | `usePhoneComposerFold.unfold` | Unfold with synchronous focus (TR-003) |
| DS-003 | Primary | UC-004 | - | Stop tap (folded) | interrupt sent; Stop gone when the run stops | `PhoneFoldedComposer` → composer target | Stop while folded (TR-006/007) |
| DS-003R | Return/Event | UC-004 | DS-003 at the composer target's `interrupt` | run status changes | Stop state recomputed | `resolveRunStopAction` | "Stopping…", then gone |
| DS-004 | Primary | UC-006, 010 | - | a setting row renders | label whole; value takes the rest | `MobileSettingRowShell` | Rows |
| DS-005 | Primary | AC-007 | - | the field gets focus, keyboard opens | page resized; header stays | mobile build `app.head.viewport` (browser) | Keyboard |
| DS-007 | Return/Event | UC-015 | DS-005 at the browser's layout resize | layout viewport shrinks (keyboard) | picture refit, noVNC coordinates updated | `usePictureZoom` / noVNC (existing, unchanged) | Taps stay on target after the refit |
| DS-006 | Bounded local | TR-008, TR-010 | DS-001 at `usePhoneComposerFold` | run change, availability lost, `messageNotDelivered` set | `folded = false` | `usePhoneComposerFold` | Resets |

**Area** (UC-011…016 screens added by SR-004, all `Keep`):
- `MobilePairingBootstrap.vue`, `MobileRunSetup.vue`, `MobileChoiceSheet.vue`, `MobileTextSheet.vue`, `MobileBottomSheet.vue`, `MobileApplicationConfigure.vue`, `MobileFiles.vue`, `MobileNodeDesktop.vue`, `MobileNodeDesktopClipboard.vue`, `composables/usePictureZoom.ts`;
- `AgentEventMonitor.vue`;
- `usePhoneComposerFold.ts` (new);
- `PhoneFoldedComposer.vue` (new);
- `agentPrimaryAction.ts`;
- `useComposerTarget.ts` (Keep);
- `AgentUserInputTextArea.vue` (Keep);
- `MessagePrimaryActionButton.vue` (Keep, reused);
- `MobileRunTargetView.vue` (Keep);
- `MobileSettingRowShell.vue`;
- `phone-conversation.css`;
- `nuxt.config.ts`;
- en/zh-CN `agents.ts`;
- `AgentContext.ts` (Keep).

## Primary Execution Spine(s)

- **DS-001:** `Conversation tap (AgentEventMonitor feed) -> usePhoneComposerFold.onConversationClick (available? hasComposer? tap rule) -> fold(): blur field, folded = true -> AgentEventMonitor hides the region (v-show) -> PhoneFoldedComposer renders (dot from hasUnsentInput)`
- **DS-002:** `Keyboard button (PhoneFoldedComposer) -> emit unfold -> usePhoneComposerFold.unfold(): show the region now, folded = false, focus the field in the same handler -> browser opens the keyboard -> viewport resizes (DS-005)`
- **DS-003:** `Stop (PhoneFoldedComposer, kind from resolveRunStopAction) -> target.interrupt() -> activeContextStore.interruptGeneration() -> run status -> DS-003R`
- **DS-004:** `MobileSettingRowShell render -> label (whole words, min-content) + value (flex-1, truncate)`
- **DS-005:** `/mobile page head (viewport ..., interactive-widget=resizes-content) -> keyboard opens -> layout viewport shrinks -> header and conversation stay above the box`

## Return Or Event Spine(s)

- **DS-003R** (`DS-003 at target.interrupt`): the run's `currentStatus` and `interruptPending` change on the context, and `PhoneFoldedComposer`'s computed (via `resolveRunStopAction`) moves `interrupt` → `stopping` → null.

## Bounded Local / Internal Spines

- **DS-001L** (attached at `DS-001 at usePhoneComposerFold.onConversationClick`):
  `pointerdown (capture): note time, selection, keyboard showing -> click: target acts on tap? ignore -> selection cleared? ignore -> long press (> 500 ms)? ignore -> keyboard showing? blur only -> fold()`.
  It matters because it is the whole of TR-001, TR-002 and TR-004.
- **DS-006** (attached at `DS-001 at usePhoneComposerFold`): watchers on the run id, availability and `messageNotDelivered` set `folded = false` (TR-008, TR-010).

## Spine Narratives (Mandatory)

| Spine | Narrative | Nodes | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | A plain tap on a phone's conversation folds the box; the corner button appears, with the dot when input waits | monitor, fold owner, folded component | fold owner | phone-size rule, keyboard detector |
| DS-002 | The button shows the box and focuses its field within the tap, so iOS and Android open the keyboard | folded component, fold owner | fold owner | — |
| DS-003 | Stop while folded uses the run's own stop rule and interrupt | folded component, composer target | composer target (interrupt), `agentPrimaryAction` (rule) | — |
| DS-005 | The phone build tells the browser to resize for the keyboard | page head | mobile build config | — |

## Spine Actors / Main-Line Nodes

`AgentEventMonitor`, `usePhoneComposerFold`, `PhoneFoldedComposer`, the composer target (`useComposerTarget`), `agentPrimaryAction`, `MobileSettingRowShell`, the mobile build head.

## Ownership Map

```text
usePhoneComposerFold (composables/agentInput/usePhoneComposerFold.ts; planned)
- Decides: whether the fold is available (phone runtime AND phone size: screen's shorter side < 600 or window < 600, re-read on resize);
  which taps fold (TR-001/002, the acts-on-tap rule, long press > 500 ms, selection); whether the keyboard is showing
  (field focused AND visualViewport reduced by more than max(120 px, 15%) from the tallest height seen at this width); when to reset (TR-008, TR-010)
- Holds or writes: folded (ref); the keyboard detector's tallest height per width (instance state); pointerdown notes
- Creates: none
- Starts: visualViewport and window resize listeners (on mount, removed on unmount)
- Publishes to: none (exposes refs and handlers to its host)
- Used by: DS-001, DS-001L, DS-002, DS-006
- Does not own: the draft (AgentContext); the Stop rule (agentPrimaryAction); whether a box exists (AgentEventMonitor's hasComposer, passed in)

PhoneFoldedComposer (components/agentInput/PhoneFoldedComposer.vue; planned)
- Decides: nothing beyond presentation (button, dot, Stop placement, spoken name)
- Holds or writes: none
- Creates: none
- Starts: none
- Publishes to: emits `unfold`; calls target.interrupt()
- Used by: DS-001 (render), DS-002 (button), DS-003
- Does not own: the waiting rule (hasUnsentInput); the stop rule (resolveRunStopAction); the interrupt (composer target)

AgentEventMonitor (components/workspace/agent/AgentEventMonitor.vue; existing, modified)
- Decides: Now: whether the composer region renders (`!readOnly`, owningApplication: :42-43). After: the same, once, as `hasComposer`, used by the template and passed to the fold owner
- Holds or writes: Now: filePreviewStatus (:110). After: plus the composer region element ref and its id
- Creates: the region id (useId)
- Starts: none
- Publishes to: binds the feed's pointerdown/click to the fold owner; renders PhoneFoldedComposer
- Used by: DS-001, DS-002
- Does not own: the fold rules (usePhoneComposerFold)

agentPrimaryAction (services/runSubmission/agentPrimaryAction.ts; existing, modified)
- Decides: Now: the composer's primary action (:23-45); whether a draft is sendable (:57-58).
  After: plus resolveRunStopAction(status, interruptPending) → 'interrupt' | 'stopping' | null (used by :29-31's branch) and hasUnsentInput(draft) (text, files or skill tags)
- Holds or writes / Creates / Starts / Publishes to: none
- Used by: DS-003, DS-003R, DS-001 (dot); the text area (unchanged)
- Does not own: the interrupt call (composer target)

MobileSettingRowShell (components/mobile/MobileSettingRowShell.vue; existing, modified)
- Decides: Now: label flex-1, value capped at 55%. After: label whole-word (min-content, no break inside a word), value flex-1, truncated
- Used by: DS-004 (UC-006, UC-010)

Mobile build head (nuxt.config.ts app.head.viewport when isMobileWebBuild; existing, modified)
- Decides: After: the /mobile and demo builds' viewport includes interactive-widget=resizes-content
- Used by: DS-005
```

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Phone-size rule | DS-001 | fold owner | Fold only on phones (DEC-003) | iPad keeps the box | In the monitor, it would mix with layout |
| Keyboard detector | DS-001L | fold owner | TR-004 vs. Android Back | Round-2 bug 2 | Module-level state leaks across instances and tests |
| Localization keys | DS-001 | folded component | Spoken names | a11y | — |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Found | Decision | Why New |
| --- | --- | --- | --- | --- | --- |
| Stop rule | interrupt, stopping, interruptPending, primary action | `services/runSubmission`, `components/agentInput` | `agentPrimaryAction.ts:29-31` | Extend (extract `resolveRunStopAction`) | — |
| Waiting input | hasDraft, sendable, requirement.trim, contextFilePaths.length | the same, plus `stores` | `hasSendableDraft` (`:57-58`), different rule | Extend (`hasUnsentInput` beside it) | Files count for "waiting" but not for "sendable" |
| Stop button look | MessagePrimaryActionButton | `components/agentInput` | `MessagePrimaryActionButton.vue` | Reuse | — |
| Phone size | matchMedia, screen.width, innerWidth, 600/768/1024 | `composables`, `components/mobile`, `utils`, css | `useMobileSplitLayout` (1024, two panes) | Create New (in the fold owner) | It decides a different layout |
| Keyboard showing | visualViewport, keyboard, resize | the same, plus `components/mobile/views` | `MobileNodeDesktopClipboard.vue:84-95` (keeps one row in view on `visualViewport` resize; it decides nothing about whether a keyboard is showing) | Create New (in the fold owner) | The clipboard handler scrolls one row into view on every resize; it holds no tallest-height baseline and answers no "is the keyboard showing" question. The fold needs that answer (TR-004 vs Android Back). Different rule; the clipboard handler is a Keep (UC-016). |
| Viewport | viewport, interactive-widget, app.head | `nuxt.config.ts`, `app.vue`, layouts | the Nuxt default | Extend the config | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Consistent | Drift | Action |
| --- | --- | --- | --- | --- | --- |
| Fold owner | `usePhoneComposerFold` | Yes | Yes (`composer` is the box everywhere: `useComposerTarget`) | Low | — |
| Folded buttons | `PhoneFoldedComposer` | Yes | Yes | Low | — |
| Stop rule | `resolveRunStopAction` | Yes | Yes (beside `resolveAgentPrimaryAction`) | Low | — |
| Waiting input | `hasUnsentInput` | Yes | Yes (distinct from `hasSendableDraft`) | Low | — |

## Ownership Overlap Check (Mandatory)

### Pass 1

| Item | Owners (`path:line`) | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- |
| Stop state (interrupt/stopping) | `agentPrimaryAction.ts:29-31`; reference `PhoneFoldedComposer` stopKind | One owner | `agentPrimaryAction` (`resolveRunStopAction`) | The folded Stop and `resolveAgentPrimaryAction` both call it |
| Interrupt call | `AgentUserInputTextArea.vue:318-323` and the folded Stop, both `target.interrupt()` | One owner (the composer target) | The two call sites call one owner's method; there is no policy to share | — |
| "Input waiting" | reference `PhoneFoldedComposer.waiting`; `hasSendableDraft` | Separate owners | `hasSendableDraft` (`:57-58`) excludes files; "waiting" includes them. A change to the send rule (for example letting files alone be sent) touches only `hasSendableDraft`. Both live in one module. | `hasUnsentInput` added |
| Box exists | `AgentEventMonitor.vue:42-43` template; reference `hasComposer` | One owner | `hasComposer` in the monitor, used by the template and the fold | Template uses `hasComposer` |
| Keyboard state | reference module-level detector | One owner | The fold owner's instance | No module state |

### Pass 2

Re-check of the "separate" verdict: the cited lines show different inputs (files), and the requirement change named touches one. No new item. Settled.

## Ownership Boundaries

- The fold owner is the only place that decides fold, unfold and resets.
- The monitor hosts it and renders.
- The folded component renders and calls the composer target.
- Stop rules live in `agentPrimaryAction`, and the interrupt lives in the composer target.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix |
| --- | --- | --- | --- | --- |
| `usePhoneComposerFold` | tap rule, keyboard detector, phone-size rule, resets | `AgentEventMonitor` | The monitor or component setting `folded` directly, or reading the detector | Add to the composable's API |
| composer target | `interrupt` → store | folded Stop, text area | The folded Stop calling `activeContextStore.interruptGeneration` directly | Use `target.interrupt` |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `components/workspace/agent/AgentEventMonitor.vue` | `composables/agentInput/usePhoneComposerFold.ts` | DS-001/002/006 | Allowed |
| `components/workspace/agent/AgentEventMonitor.vue` | `components/agentInput/PhoneFoldedComposer.vue` | DS-001 render | Allowed |
| `components/agentInput/PhoneFoldedComposer.vue` | `composables/agentInput/useComposerTarget.ts` | DS-003, the dot | Allowed |
| `components/agentInput/PhoneFoldedComposer.vue` | `services/runSubmission/agentPrimaryAction.ts` | DS-003, the dot | Allowed |
| `components/agentInput/PhoneFoldedComposer.vue` | `components/agentInput/MessagePrimaryActionButton.vue` | DS-003 | Allowed |
| `components/workspace/agent/AgentEventMonitor.vue` | `utils/remoteAccess/mobileRuntime.ts` | DS-001 gate (existing edge, `:117`; it passes `phoneRuntime` to the fold owner) | Allowed (Keep) |
| `composables/agentInput/usePhoneComposerFold.ts` | `utils/remoteAccess/mobileRuntime.ts` | — | Forbidden: the runtime flag is passed in as `phoneRuntime` |
| `components/agentInput/PhoneFoldedComposer.vue` | `composables/useLocalization.ts` | spoken names | Allowed |
| `components/agentInput/PhoneFoldedComposer.vue` | `@iconify/vue` | the keyboard icon | Allowed |
| `composables/agentInput/usePhoneComposerFold.ts` | `vue` | refs, watchers, lifecycle | Allowed |
| `composables/agentInput/usePhoneComposerFold.ts` | `components/**` | — | Forbidden |
| `components/agentInput/PhoneFoldedComposer.vue` | `stores/**` (direct interrupt) | — | Forbidden (boundary bypass) |
| `services/runSubmission/agentPrimaryAction.ts` | `components/**`, `composables/**` | — | Forbidden |

- **Contracts:** none.
- **Collaborators:**
  - the fold owner receives all of these from its host as call arguments: `phoneRuntime` (boolean), `hasComposer` (computed), `runId` (getter), `notDelivered` (getter of the composer target's `context.messageNotDelivered`), `region` (the composer region element ref) and `field` (getter);
  - no process-wide binding is added;
  - `useComposerTarget` is an existing function that reads the active composer target from the run stores (it is not an injection); `PhoneFoldedComposer` calls it, as `AgentUserInputForm` does.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `usePhoneComposerFold({ phoneRuntime: boolean, hasComposer: Ref<boolean>, runId: () => string, notDelivered: () => unknown, region: Ref<HTMLElement \| null>, field: () => HTMLTextAreaElement \| null })` → `{ folded: Readonly<Ref<boolean>>, available: Readonly<Ref<boolean>>, onFeedPointerDown, onFeedClick, unfold }` | The run screen's composer region | Fold rules | One host instance per monitor | Owns rules; not a forwarder. `field` is the host's getter `() => region.value?.querySelector('textarea') ?? null`: the region's only text field (the box's). `unfold` shows `region` synchronously and focuses `field()` in the same handler. |
| `PhoneFoldedComposer` prop `controls: string` | The folded button | `aria-controls` target | The composer region element's id (`useId()` in the monitor) | Emits `unfold` |
| `resolveRunStopAction(status, interruptPending)` | The run's stop state | `'interrupt' \| 'stopping' \| null` | — | Used by `resolveAgentPrimaryAction` |
| `hasUnsentInput({ requirement, contextFilePaths, requestedSkillNames })` | The composer's draft | Anything waiting | — | Beside `hasSendableDraft` |

## Interface Boundary Check

| Interface | Singular | Explicit | Risk | Action |
| --- | --- | --- | --- | --- |
| all four | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `composables/agentInput`, `components/agentInput` (composer) | fold rules, folded buttons | DS-001…003 | Extend |
| `services/runSubmission` | stop rule, draft checks | DS-003 | Extend |
| `components/mobile` | setting rows | DS-004 | Modify |
| build config | viewport | DS-005 | Modify |

## Draft File Responsibility Mapping

As the final mapping.

## Reusable Owned Structures Check

| Logic | File | Owner | Why | Redundant Removed | Overlap Removed | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Stop rule | `agentPrimaryAction.ts` | runSubmission | Two consumers | Yes | Yes | A second primary-action resolver |

## Shared Structure Tightness Check

N/A: no new shared type beyond the two functions.

## Final File Responsibility Mapping

| File | Owner | Concern |
| --- | --- | --- |
| `composables/agentInput/usePhoneComposerFold.ts` | fold owner | All fold rules (about 140 lines) |
| `components/agentInput/PhoneFoldedComposer.vue` | folded buttons | Corner buttons (about 70 lines) |
| `components/workspace/agent/AgentEventMonitor.vue` | run conversation host | Host and render (143 → about 185 lines) |
| `services/runSubmission/agentPrimaryAction.ts` | primary action and draft rules | Plus 2 functions |
| `components/mobile/MobileSettingRowShell.vue` | setting row | Layout |
| `assets/css/phone-conversation.css` | phone conversation styles | Folded end padding (60 px); card-wide Switch model picker |
| `nuxt.config.ts` | build config | Mobile viewport |
| `localization/messages/{en,zh-CN}/agents.ts` | copy | 2 keys |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/composables/agentInput/usePhoneComposerFold.ts` | File | Add | fold owner | TR-001…004, 008, 010; phone rule; keyboard detector | Module-level mutable state; component imports | — |
| `autobyteus-web/components/agentInput/PhoneFoldedComposer.vue` | File | Add | folded buttons | VIS-002…005 | Its own stop or waiting rule | — |
| `autobyteus-web/components/workspace/agent/AgentEventMonitor.vue` | File | Modify | host | `hasComposer`; region `v-show`, id and ref; feed handlers; folded class | Fold rules | — |
| `autobyteus-web/services/runSubmission/agentPrimaryAction.ts` | File | Modify | rules | `resolveRunStopAction`, `hasUnsentInput` | UI code | — |
| `autobyteus-web/components/mobile/MobileSettingRowShell.vue` | File | Modify | row | Whole labels; value flex | — | — |
| `autobyteus-web/assets/css/phone-conversation.css` | File | Modify | styles | `.composer-folded` end padding; picker width | — | — |
| `autobyteus-web/nuxt.config.ts` | File | Modify | config | `app.head.viewport` for `isMobileWebBuild` | — | (The reference's runtime `useKeyboardResizesContent` is not adopted) |
| `autobyteus-web/localization/messages/en/agents.ts`, `zh-CN/agents.ts` | File | Modify | copy | `agents.composerFold.open`, `openWithDraft` | — | — |
| `autobyteus-web/components/agentInput/AgentUserInputTextArea.vue`, `AgentUserInputForm.vue`, `ContextFilePathInputArea.vue`, `MessagePrimaryActionButton.vue` | File | Keep | composer | Unchanged (DEC-004) | — | — |
| `autobyteus-web/composables/agentInput/useComposerTarget.ts`, `types/agent/AgentContext.ts`, `components/mobile/runScreen/MobileRunTargetView.vue` | File | Keep | — | Unchanged | — | — |
| `autobyteus-web/components/mobile/MobilePairingBootstrap.vue`, `newRun/MobileRunSetup.vue`, `newRun/MobileChoiceSheet.vue`, `newRun/MobileTextSheet.vue`, `MobileBottomSheet.vue`, `applications/MobileApplicationConfigure.vue`, `views/MobileFiles.vue`, `views/MobileNodeDesktop.vue`, `views/MobileNodeDesktopClipboard.vue`, `composables/usePictureZoom.ts` | File | Keep | their screens | Pass through the viewport change (UC-011…016); unchanged unless a fallback is chosen | — | — |
| `autobyteus-android/app/src/main/AndroidManifest.xml` | File | Keep (F-2 only if chosen) | Android shell | — | — | — |
| Tests: `composables/agentInput/__tests__/usePhoneComposerFold.spec.ts`, `components/agentInput/__tests__/PhoneFoldedComposer.spec.ts`, `services/runSubmission/__tests__/agentPrimaryAction.spec.ts` (extend), `components/workspace/agent/__tests__/…` (monitor fold), `components/mobile/__tests__/MobileSettingRowShell.spec.ts` (extend or add) | File | Add / Modify | tests | AC-001…009 | — | — |

## Folder Boundary Check

| Folder | Depth | Clear | Risk | Note |
| --- | --- | --- | --- | --- |
| `composables/agentInput`, `components/agentInput` | composer UI | Yes | Low | Beside `useComposerTarget` and the box |

## Derived Layering

N/A.

## Legacy Removal Policy (Mandatory)

- Obsolete: the 55% value cap in `MobileSettingRowShell` (replaced).
- Compatibility kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By | Notes |
| --- | --- | --- | --- |
| `resolveAgentPrimaryAction`'s inline Running branch (`agentPrimaryAction.ts:29-31`) | Its rule moves to one function | `resolveRunStopAction` | Same results |
| `MobileSettingRowShell` `max-w-[55%] flex-shrink-0` value and `flex-1` label | The new row layout | Whole-label plus flex value | UC-006 |

No dead code was found in the touched files (search of the exports of the touched modules; none unused).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| A runtime viewport mutation (reference `useKeyboardResizesContent`) beside the default head | Copying the reference | Rejected | The static mobile-build head; one owner, no mount/unmount mutation |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Folded Stop | `const stop = computed(() => resolveRunStopAction(ctx.state.currentStatus, ctx.interruptPending))`, then `target.interrupt()` | `ctx.state.currentStatus === Running ? (ctx.interruptPending ? 'stopping' : 'interrupt') : null` in the component | One stop rule |
| Unfold | `region.style.display = ''; folded.value = false; field.focus()` in the click handler | `folded.value = false; nextTick(() => field.focus())` | iOS opens the keyboard only for a focus inside the gesture |
| Viewport | `app.head.viewport: isMobileWebBuild ? 'width=device-width, initial-scale=1, interactive-widget=resizes-content' : undefined` | Editing `meta[name=viewport]` on mount | Static, one owner |

## Change / Refactor Sequence

1. `agentPrimaryAction.ts`: extract `resolveRunStopAction`, add `hasUnsentInput`, with unit tests. The existing tests stay green.
2. `usePhoneComposerFold.ts`, with unit tests (jsdom: tap rule, long press, selection, keyboard detector with a stubbed `visualViewport`, resets).
3. `PhoneFoldedComposer.vue`, with tests (dot, spoken names, Stop states, interrupt call).
4. `AgentEventMonitor.vue` wiring and `phone-conversation.css`; monitor tests: phone fold, desktop and iPad no fold, read-only and app-owned no button, TR-008/010.
5. `MobileSettingRowShell.vue`, with tests and screenshots at Largest (VIS-009/010; UC-010 surfaces).
6. `nuxt.config.ts` viewport; `build:mobile-web` and `build:mobile-web --demo` both pass.
7. **Proof, in this order:**
   - (a) a phone-touch sweep on the production `/mobile` build (adapt Product's `sweep.mjs`), at 412/360 px, Standard/Largest;
   - (b) an Android emulator walk in Chrome **and in the Android app** (Gboard), with the keyboard up, on every keyboard-taking screen (AC-007, U-002):
     - the run screen;
     - the pairing paste field (UC-011);
     - New run, its choice-sheet search and text sheet, also opened from a run's Settings and the Switch model card (UC-012);
     - application configure (UC-013);
     - Files search (UC-014);
     - node desktop Control: type, then tap a known point on the refit picture and confirm where it lands on the node (UC-015);
     - node desktop clipboard paste (UC-016).

     A failure triggers the escalation and its fallbacks F-1…F-3;
   - (c) the iOS app in the iOS Simulator: the unfold tap shows the software keyboard (AC-010, DEC-005); with the keyboard up, check the run screen, New run and node desktop Control.

## Key Tradeoffs

- **A static viewport for the whole mobile build** gives one owner and no flash before scripts run. Its blast radius is every phone screen; step 7b checks that.
- **The keyboard heuristic** (a reduction of more than max(120 px, 15%)) is a measured threshold, per the spec. It does not prescribe exact numbers; the tests stub `visualViewport`.

## Risks

- **U-002:** `interactive-widget` in the Android app's WebView and the iOS app's WKWebView. The escalation trigger and fallbacks F-1…F-3 apply.
- **UC-015:** the refit of the node desktop with the keyboard up (DEC-006) is proved by the walk's tap-point check.
- **iOS** focus proof is in the Simulator; the real device is the founder's check (DEC-005).
- **Feed controls** not covered by the acts-on-tap list might fold. The sweep taps every control on every run; any miss is fixed by `data-no-fold` or the list.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 (plain tap, phone) | Pass | — |
| UC-001 with the keyboard up (TR-004) | Pass | — |
| UC-001 after Android Back (focus kept, no keyboard) | Fixed | The reference's module-level detector became an instance detector (Principle 13) |
| UC-002 unfold on iOS | Fixed | Focus moved inside the handler, with the region shown synchronously |
| UC-003 (each non-fold tap) | Pass | DS-001L |
| UC-004 Stop folded / stopping / gone | Fixed | The stop rule now has one owner (O-1) |
| UC-005 dot (text, files, skills) | Fixed | `hasUnsentInput` has one owner (O-2) |
| UC-006, UC-010 rows | Pass | — |
| UC-011…016 keyboard screens | Fixed (ARCH-REV-001 AR-001) | Listed with outcomes; the node desktop refit decided (DEC-006); added to walk 7b; fallbacks F-1…F-3 listed |
| Dependencies (AR-002) | Fixed | The runtime flag is passed in; localization and icon edges listed |
| Interfaces (AR-003) | Fixed | `controls` and `field`/`region` defined; DOM coupling recorded as a deviation with its guarding test |
| UC-007 form untouched | Pass | Keep rows |
| UC-008 desktop / UC-009 no box / iPad | Pass | `hasComposer` plus the availability gate |
| TR-008 not delivered → open; TR-010 run change, widen → open | Pass | DS-006 |
| Overlap check settled | Pass | Two passes |
| Dependencies all used by a spine; none hidden | Pass | — |
| Change inventory covers the area | Pass | — |

## Guidance For Implementation

- **Reproduction to start from:**
  - the founder's round-1 bugs (first tap not folding after Android Back; blank above the box) reproduce on the production `/mobile` build in Android Chrome (Product evidence `round-2-sweep/emulator/before-*.png`);
  - the blank screen reproduces today without the fold, by tapping the box on a short conversation.
- **Copy:**
  - `agents.composerFold.open` = "Open the message box" / "打开消息框";
  - `agents.composerFold.openWithDraft` = "Open the message box. Your draft is waiting." / "打开消息框。你的草稿还在。".
- **Visuals:** follow the spec's dimensions exactly (44 px buttons, `bottom-4 right-3 z-30`, `gap-2`, `ph:keyboard` 24 px, `blue-600` 10 px dot with a white ring, 60 px end padding).
- **Releases:** no release; the founder checks on his phone before any release.
