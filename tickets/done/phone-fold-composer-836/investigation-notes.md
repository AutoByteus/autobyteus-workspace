# Investigation Notes

## Investigation Meta

- Package: `phone-fold-composer-836`; Task autobyteus-836.
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836`, `codex/phone-fold-composer-836`.
- Base: `origin/personal` `b8485fcf1b`, fetched 2026-12-14. Finalization target: `origin/personal`.
- Authorities read (2026-12-14):
  - `SKILL.md` (updated);
  - `references/requirements-engineering.md` (updated);
  - `references/ticket-scope.md` (updated);
  - `references/finding-the-cause.md` (unchanged, read earlier in this conversation).
- Status: requirements investigation done for the Product brief. Architecture investigation follows the approved design.

## Source Log

| ID | Type | Source | Finding | How |
| --- | --- | --- | --- | --- |
| S-01 | User | Task autobyteus-836; screenshot `ctx_fa7ca847c451__12.jpg` (phone, a failed-turn card with Switch model open) | The founder wants a tap on the conversation to fold the message box into a small keyboard button at the bottom right, and a tap on the button to bring it back. The screenshot shows the box at about 17% of the screen height: a "Context Files (0) (drag, paste, or upload) +" row, then a two-line placeholder "Ask anything · @ for an agent or team" with the send button. In the Switch model card, "Runtime" wraps to "Runti / me" and the runtime and model values are cut off. | Read; viewed |
| S-02 | Code | `components/mobile/runScreen/MobileRunTargetView.vue` (the phone run screen: a 56 px header, then `AgentEventMonitor` filling the rest, `overflow-clip`) | The phone conversation is `AgentEventMonitor` with `phone-conversation`. | Read |
| S-03 | Code | `components/workspace/agent/AgentEventMonitor.vue:1-54` | Feed (`AgentConversationFeed`, flex-1), then status lines, then the composer area (`slot composerContext`, `CollaboratorAddFailureNotice`, `MessageNotDeliveredNotice`, then `AgentUserInputForm`). Read-only runs and runs an application owns have no box. The component is shared with the desktop; `phoneConversation = isMobileRemoteAccessRuntime()`. | Read |
| S-04 | Code | `components/agentInput/AgentUserInputForm.vue` | The box is `ContextFilePathInputArea` (not for runs on another node), then skill chips, then `AgentUserInputTextArea`. | Read |
| S-05 | Code | `components/agentInput/AgentUserInputTextArea.vue:133,185-232` | The text is a local mirror of **`context.requirement`**: "The exact AgentContext owns every unsent edit". Context files and skill tags are also on the context. **Hiding or unmounting the box loses nothing.** | Read |
| S-06 | Code | `AgentUserInputTextArea.vue:40-47,318-332` | The send button turns into **stop** (interrupt / stopping) while the agent works. The voice-input button sits beside it. | Read |
| S-07 | Code | `components/conversation/TurnFailureSwitchPicker.vue:22-36` uses `components/mobile/newRun/MobileRuntimeModelRows.vue` | The Switch model rows are shared with New run. The wrapping label comes from the row layout (to check in design). | Read |
| S-08 | Code | the `components/mobile/**` phone screens; `useMobileSplitLayout` (iPad landscape split) | The phone UI runs in the mobile runtime on phones and iPads. | Read |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| U-001 | Unknown | Whether the conversation feed's links, tool cards, code blocks, selection and scroll each tell a tap from a scroll or press | Design investigation |
| R-001 | Risk | The on-screen keyboard and the folded button: iOS WKWebView and Android WebView resize differently | Design; device check by the founder |

## Supplement inventory

| Artifact | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `product-design-request.md` | Solution Designer | Brief to the Product Team | Sent 2026-12-14 |

## Architecture Investigation (2026-12-14, after approval)

Authorities read: `references/design-principles.md` (updated), `DESIGN.md` (re-read; rules 11, 12, 13), `templates/design-spec-template.md` (updated).

| ID | Type | Source | Finding | How |
| --- | --- | --- | --- | --- |
| A-01 | Code | Product reference `autobyteus-web-design` `e4fecac7..315a48e2` | Delta: new `PhoneFoldedComposer.vue`, `usePhoneComposerFold.ts`, `useKeyboardResizesContent.ts`; modified `AgentEventMonitor.vue` (+55), `MobileRemoteAccessShell.vue` (+3), `MobileSettingRowShell.vue`, `phone-conversation.css`, en/zh-CN `agents.ts`. The baseline differs from production only in prototype-only lines (`AgentReconnectComposerNotice`, `isIosDemo`, a notice prop). `MobileSettingRowShell.vue`, `phone-conversation.css`, `AgentUserInputTextArea.vue` and `MessagePrimaryActionButton.vue` are byte-identical to production. | Measured (`shasum`, `diff`) |
| A-02 | Code | `services/runSubmission/agentPrimaryAction.ts:23-58` | One owner decides the composer's primary action. Running → `interrupt`, or `stopping` when `interruptPending` (`:29-31`). `hasSendableDraft` = text or skill tags; files alone are not sendable (`:52-58`). The reference's folded Stop re-derives the Running/interruptPending rule, and its dot re-derives "something waiting" in the component: second owners (design O-1, O-2). | Read |
| A-03 | Code | `components/agentInput/AgentUserInputTextArea.vue:139-149` (primary action from `resolveAgentPrimaryAction`), `:318-323` (`handleStop` → `target.interrupt()`); `composables/agentInput/useComposerTarget.ts:32-36,78` (`access`, `interrupt` → `activeContextStore.interruptGeneration()`) | Stop goes through the composer target's `interrupt`. The folded Stop must call the same. | Read |
| A-04 | Code | `types/agent/AgentContext.ts:18-21,30` | `requirement`, `contextFilePaths`, `requestedSkillNames`, `messageNotDelivered` (TR-008) live on the run's context. | Read |
| A-05 | Code | `nuxt.config.ts:12` (`isMobileWebBuild = AUTOBYTEUS_MOBILE_WEB_BUILD === 'true'`), `scripts/build-mobile-web.mjs:58-64` (the /mobile and demo builds set it); no explicit `viewport` in the config (Nuxt's default `width=device-width, initial-scale=1`) | The phone pages are their own build. `interactive-widget` can be set statically for that build in `app.head.viewport`, rather than by mutating the DOM at mount (the reference's `useKeyboardResizesContent`). | Read |
| A-06 | Code | `composables/mobile/useMobileSplitLayout.ts:1-18` (matchMedia, min-width 1024 px); `composables/useSettingsNavigationResize.ts:16`; `composables/popover/useAnchoredPopover.ts:48` | No existing "phone, not tablet" rule (shorter side < 600 px). The fold's rule is new; `useMobileSplitLayout` decides a different thing (one pane vs two). | Read (search: matchMedia, screen.width, innerWidth, min-width 600/768/1024) |
| A-07 | Code | `components/mobile/MobileSettingRowShell.vue` (72 lines), used by `MobileModelSettingRows.vue`, `MobileChoiceSheet.vue`, `MobileMultiChoiceSheet.vue`, `MobileTextSheet.vue`, `MobileApplicationSettingRow.vue` | UC-006's row change passes through New run, run Settings, the switch picker and application settings: UC-010 (passing through). | Read (grep of users) |
| A-08 | Code | `autobyteus-android/app/src/main/AndroidManifest.xml` (no `windowSoftInputMode`) | The Android app's WebView keyboard behavior is the default. Whether `interactive-widget` changes it there is unknown (U-002); the founder's tests were in Chrome. | Read |
| A-09 | Code | `components/mobile/runScreen/MobileRunTargetView.vue:22-43` | Every phone run (agent, team member, remote) mounts `AgentEventMonitor`; an unreachable run mounts `RemoteRunNotice` instead (TR-009). | Read |

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| U-002 | Unknown | `interactive-widget=resizes-content` in the Android app's WebView and in the iOS app's WKWebView (both load /mobile) | Implementation verifies on the Android emulator (app) and the iOS simulator (app), with the keyboard up |

## Investigation For The Smaller Scope (2027-01-01, base `origin/personal` b48cd48868)

Authorities read: `design-principles.md`, `requirements-engineering.md`, `ticket-scope.md`, `reality-check.md`, `finding-the-cause.md`, `handoff.md`, `project-documents.md`, the repository's `DESIGN.md` (in full), and the test catalog and layer parts of `TESTING.md`. All paths are in `autobyteus-web/`.

| ID | Source | Finding | How |
| --- | --- | --- | --- |
| B-01 | `components/workspace/agent/AgentEventMonitor.vue:45-57,137-138` | The box region shows when there is no Agent Builder notice, no application's run and the run is not read-only. The builder notice never shows on the phone (`utils/mobileFeatureGates.ts`). `phoneConversation` is decided once here. | Read |
| B-02 | `services/runSubmission/agentPrimaryAction.ts:29-33` | Since autobyteus-925 a working run answers `stopping` when a Stop is pending, `interrupt` only without a draft, and otherwise goes on to the send rules. The folded Stop needs the same rule without the draft. | Read |
| B-03 | `composables/mobile/useKeyboardHeight.ts` (new since December, autobyteus-986), one user: `components/mobile/views/MobileDesktopViewer.vue:200` | It already owns "what the soft keyboard takes": the tallest window seen per width minus the height seen now, with 100 px as the least for a keyboard. It answers only while one given field has the focus. December's fold had its own detector, and so does the Product reference (module state): a second owner now. | Read |
| B-04 | `composables/mobile/useMobileKeyboardScrollRestore.ts:13-20` | It already decides "is this a text field" (private to the file). The reference decides it again. | Read |
| B-05 | `components/workspace/agent/AgentConversationFeed.vue:120-142,262-300` (script lines) | The feed owns "at the latest message" (`shouldStickToBottom`, 40 px), the scroll to it, and the gate that keeps its own scrolls from loading earlier pages. It checks after an update, not when its own size changes. The reference adds a second owner that reads `.conv-feed` from outside and writes `scrollTop` past that gate. The file has 512 lines (496 not blank). | Read |
| B-06 | `composables/mobile/useKeyboardResizesContent.ts`, one user: `pages/settings.vue:364`; `components/mobile/MobilePairedShell.vue` (`<MobileRunScreen v-if>`) | The viewport setting the run screen needs exists. The run screen is mounted only while it is the open screen, so setting it there leaves every other phone screen as it is. | Read |
| B-07 | `autobyteus-android/.../ui/SystemBarInsets.kt:18-30` | The Android app gives the page's view the keyboard's room itself (`Type.ime()`), so the page is resized there without the viewport setting. U-002's Android half is settled by reading; the emulator walk confirms it. | Read |
| B-08 | `composables/userActionRequests/useFieldAboveKeyboard.ts` | When the feed's size changes while a card's field has the focus, the card scrolls that field into view in the next animation frame. A scroll to the latest made directly in the size change therefore comes first, and the field wins. | Read |
| B-09 | `stores/userActionFormStore.ts:12-23,60-64` | A request card takes no input for its first 500 ms. It is tied to the arrival of a form, not to the message box. | Read |
| B-10 | `stores/voiceInputStore.ts:100-117`; seven readers combine `isStarting`, `isRecording`, `isTranscribing` | The store has the three states but no single "dictating" answer. | Read (grep) |
| B-11 | `services/runInterrupt/runInterrupt.ts` | One owner of what a Stop shows. The folded Stop calls the composer target's `interrupt`, as the box does (`AgentUserInputTextArea.vue:334`). | Read |
| B-12 | Product reference 1f1ac8e2..2c2714f8 | The behavior; my test of it is in SR-008. | Ran |
| B-13 | Branch `codex/phone-fold-composer-836-december` | December's `PhoneFoldedComposer.vue`, `resolveRunStopAction` and `hasUnsentInput` and their tests can be taken over; the fold composable needs the changes of this round. | Read |

Supplements: `product-design-request-2.md` (the brief), the Product spec for round 3 (normative), `evidence/product-round-3-check/` (my test).
