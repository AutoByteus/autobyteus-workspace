# Handoff: phone-fold-composer-836 → Architecture Review

- **Result:** `Architecture Design Complete`, `task_size = Medium`, `architectural_risk = High`. Rule: Large or High → `/architecture_reviewer`.
- **Task:** autobyteus-836 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`); SR-003.
- **Ticket folder:** `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836/tickets/in-progress/phone-fold-composer-836/`
- **Worktree / branch / base:** `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836`, `codex/phone-fold-composer-836`, `origin/personal` `b8485fcf1b`. Finalization target: `origin/personal`.

## Original request

The founder (2026-12-14, voice): on the phone, the message box always takes room. One tap on the conversation should fold it into a small keyboard icon at the bottom right, and a tap on the icon should bring it back. "very typical experience for mobile experience". He also said "you shouldn't change my agent input form because I need you like upload files context files".

## Approval basis

- **Requirements:** Approved (`requirements-doc.md`).
- **Product UI/UX spec:** Approved. `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md`, VIS-001…011, design repository `personal` @ 315a48e2.
- **Approval chain:**
  - the founder confirmed the behavior;
  - he delegated the round-2 approval to the Solution Designer's own validation: "if you have validated by yourself then I would say it's automatic approve";
  - that validation is SR-002.

## What to review (design-spec.md)

1. **The fold owner:** `usePhoneComposerFold`, a composable instance hosted by `AgentEventMonitor`. It holds the tap rule (TR-001/002/004), the phone-size rule (DEC-003), the instance keyboard detector (`visualViewport`), unfold with synchronous focus (iOS), and the resets (TR-008/010).
2. **`PhoneFoldedComposer`:** presentation only. Its Stop uses the new `resolveRunStopAction` in `agentPrimaryAction.ts` and calls `target.interrupt()`. The dot uses the new `hasUnsentInput` beside `hasSendableDraft`. The overlap check has two passes.
3. **The keyboard:** a static `interactive-widget=resizes-content` in the mobile build's `app.head.viewport` (`nuxt.config.ts`, `isMobileWebBuild`), instead of the reference's runtime DOM mutation. This is the High-risk item: every `/mobile` screen in Android Chrome, the Android app's WebView and the iOS app's WKWebView (U-002). Escalation trigger and proof plan: design Change Sequence step 7.
4. **`MobileSettingRowShell`:** whole-word labels and the value taking the rest of the row (UC-006), passing through its five users (UC-010).
5. **Untouched:** the composer form, by the founder's decision DEC-004.

## Documents

- `requirements-doc.md`
- `investigation-notes.md`
- `design-spec.md`
- `solution-revision-record.md`
- `product-design-request.md`
- `follow-ups.md` (FU-001)
- The Product spec and visual references, at the path above.

## Constraints

- No release; the founder checks on his phone before any release.
- Tests on isolated nodes only.

## Route record

Sent to `/architecture_reviewer`, 2026-12-14.
