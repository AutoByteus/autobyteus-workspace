# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-836 | N/A | N/A | Draft; Product Design Requested | UC-001…009 | Product brief sent |

## Revision Entries

### SR-001 — Fold the phone's message box into a bottom-right button

- **Classification:** Initial Baseline.
- **Trigger:** the founder's words, via the PM's Task.
- **Status:** Draft. The `Product Design Requested` (New Request) brief is `product-design-request.md`.
- **Decided:**
  - DEC-001: the Product team goes first;
  - DEC-002: the draft survives folding (evidence).
- **Open:** DEC-003, the devices (Product / founder).
- **Next:** the Product Team's approved spec with the founder's confirmation, then the requirements approved and the design.

### SR-002 — Product rounds 1–2; founder's approval through the Solution Designer's validation

- Round 1 (d849d1d5): the founder tried it on his phone. He found that the first tap did not fold, and the screen went blank after unfolding. He also rejected the input-form change ("you shouldn't change my agent input form because I need you like upload files context files"). UC-007 became Preserved (DEC-004, the founder's decision).
- Round 2 (103cd6a7): the form is byte-identical to personal. Bug 2 was a false "keyboard open" after Android Back, fixed with the `visualViewport` check. Bug 3 was Android Chrome not resizing for the keyboard, fixed with `interactive-widget=resizes-content` on /mobile. The iOS keyboard opens with a synchronous focus.
- The Solution Designer's own validation (2026-12-14): the form-file diff is empty; the emulator walk on campaign_lead passes every step; a sweep rerun on 12 run screens has 0 failures; the screens were checked by eye. Consistent.
- Approval: the founder (2026-12-14): "Yeah you were tested by yourself until you find like no problems yeah if if you have validated by yourself then I would say it's automatic approve". The UI/UX is approved through my validation.
- Next: Product's final spec, then requirements Approved and the design.
- Residual: iOS not tried on a real device.

### SR-003 — Requirements approved; design complete

- **Requirements:** Approved, with the Product spec as the behavior-defining supplement (315a48e2).
  - AC-001…010 added.
  - UC-010 (passing through: setting-row users) added from design finding A-07.
  - DEC-005 updated: the iOS Simulator plus the founder's device for AC-010.
- **Design:** `design-spec.md`. Two second owners from the reference are removed: O-1, the stop rule, becomes `resolveRunStopAction`; O-2, input waiting, becomes `hasUnsentInput`. The keyboard detector is an instance, not module state. The viewport is static in the mobile build head.
- **Classification:** Medium / High, because of the all-/mobile viewport blast radius across three engines and the unverified U-002. Route: architecture review.

### SR-004 — ARCH-REV-001 (Fail, Design Impact) resolved

- **AR-001:**
  - The keyboard-taking phone screens are listed as UC-011…016 (passing through), each with its outcome.
  - DEC-006: the node desktop in Control refits its picture above the keyboard, with no code change. Control never zooms (`usePictureZoom.ts:31`); the walk checks the tap point.
  - Walk 7b covers every screen, in Chrome and the Android app; the iOS Simulator covers the run screen, New run and Control.
  - Fallbacks F-1 (run screen only), F-2 (Android `adjustResize`) and F-3 (a local keep-in-view) are decided in the escalation.
  - The reuse row is corrected: `MobileNodeDesktopClipboard.vue:84-95` is found, a different rule, and kept.
- **AR-002:** `phoneRuntime` is passed in (the fold owner → `mobileRuntime` edge is forbidden); the localization, icon and vue edges are listed.
- **AR-003:** the `controls` prop and the `region`/`field` getters are defined. The DOM coupling is recorded as a deviation (DEC-004), with its guarding one-textarea test. `useComposerTarget` is a store-reading function, not an injection.
- **Requirements:** an evidence-only addition of passing-through use cases plus the AC-007 wording. Intended behavior is unchanged and the approval stands.
- **FU-002** added: a dead `ToolCallRejectionModal`.
- **Classification:** unchanged, Medium / High. Next: architecture review round 2.

### SR-005 — ARCH-REV-002 Pass (informational)

- Pass, 9.95/10. The reviewer confirmed DEC-006 in code (`usePictureZoom.ts:31-32`; `useVncSession.ts:65` `scaleViewport`) and sent the package to `/implementation_engineer`, naming AR-003.
- AR-003 (Low): the stale interface row ("Composer target (injected)") is corrected editorially in `design-spec.md`. No design change.
- Next: implementation (the reviewer's handoff).

### SR-006 — Paused by the founder (2026-12-15)

- The founder told the implementation engineer directly: "Stop the ticket please I am not sure I wanna continue or not with the ticket", then "Let's pause here". This followed my question whether the ticket is worth its scale, and my proposal to make the keyboard viewport setting depend on evidence.
- **State:**
  - branch `codex/phone-fold-composer-836` at 72f3c71bb6 (implementation commit 3fc6a459e5): the fold, the folded composer, the stop and waiting rules, the setting rows and the viewport, with tests passing;
  - the phone sweep passed 160 screens;
  - the Android Chrome walk is good;
  - IMP-06 (the app keyboard check) has not run; its tooling is ready.
- Nothing is running. The worktree is kept. Next: the founder's decision to continue (with or without the keyboard setting) or to cancel.

### SR-007 — Resumed by the founder in a smaller scope, on the latest personal (2027-01-01)

- **Trigger:** the founder resumed the ticket (verbatim in `product-design-request-2.md`).
- **Worktree:** `codex/phone-fold-composer-836` now starts from `origin/personal@ab1bd81e79`, with the ticket documents carried over. December's implementation (3fc6a459e5, 72f3c71bb6) is kept on the local branch `codex/phone-fold-composer-836-december`. A trial merge conflicted in `AgentEventMonitor.vue`, `agentPrimaryAction.ts` and `MobileSettingRowShell.vue`.
- **Scope:** only the fold. UC-006/UC-010 move to FU-003; the all-`/mobile` keyboard setting is dropped.
- **Requirements:** back to Draft. `design-spec.md` and the ARCH-REV-002 pass cover the December basis and need revision after the new design.
- **Why Product again:** the founder asked for it, and the product changed under the approved design: dictation in the phone's box (848), sending to a working agent (925), request cards (agents' questions), Agent Builder (927).
- **Next:** Product's round on the current product, my own test of it, the founder's check, then requirements, design and implementation.

### SR-008 — Product round 3 passes the Solution Designer's test (2027-01-01)

- **Round:** design branch `design/phone-fold-composer-836` at 2c2714f8, on the current product.
- **My checks, all passed** (`evidence/product-round-3-check/`):
  - my own touch walk (Pixel 7 size), with both icons: one tap on the chat folds; a tap on the icon brings the box back with the field focused; a draft is kept; a fast double tap on the icon sends nothing; no page errors;
  - the input form's files have no diff against the base;
  - a rerun of Product's walk on an Android 15 emulator with the real keyboard: 29 steps, the same states as Product's run;
  - the key screens by eye.
- **Not rerun by me:** Product's sweep of 124 chat screens (0 failed, as Product reports).
- **Not checked by anyone:** a real iPhone, real dictation (simulated), the Android app's WebView.
- **Product's three additions, accepted for the experience:** staying at the latest message when the box returns; half a second without taps on the returned box; keeping chat taps from Chrome's search panel. The design still has to judge the cost of each, and keep the first on the phone's run screen only.
- **Open, the founder:** the icon (keyboard, recommended, or pencil), and his look at it on his phone. Tailscale is off on this Mac, so there is no phone link yet.
- **Next:** his answer, Product's final spec with one icon, then the requirements and the design.
- **Icon (2027-01-01):** the keyboard, my choice. The founder asked which is typical and left it to my judgement: "Well, you know the best in the industry." Reason: a pencil usually means writing something new or editing (Gmail's compose button; New chat and edit file in AutoByteus). He can still change it when he tries it on his phone.
- **No phone link (2027-01-01):** the founder: "No, you don't have to switch tail scale on. No worries." The round is approved through my own test, under his December rule (SR-002). He checks the behaviour on his phone in the built app before any release; nothing is released without his word.

### SR-009 — Requirements approved and design revised for the smaller scope (2027-01-01)

- **Trigger:** round 3 passed (SR-008); the icon is settled and no phone link is needed.
- **Base:** rebased on `origin/personal` b48cd48868.
- **Requirements: Approved** by the Solution Designer, within the founder's direction (the references are in the document). New UC-017 to UC-023 for what the product gained since December; December's UC-006, UC-010 to UC-016 and AC-007, AC-008, AC-010 are out.
- **Design: revised.** Five rules that the Product reference decides again go to their owners in the product; two of these owners are new since December or were missed (`useKeyboardHeight`, the feed's own "at the latest"). The whole-page keyboard setting is gone.
- **Classification:** Medium / Low (December: Medium / High). ARCH-REV-002 covered December's design only.
- **Remaining before the handoff:** Product's final spec and its accepted commit.

### SR-010 — Product's final spec accepted; ready for implementation (2027-01-01)

- **Delivered:** the spec and screens in the design repository's `personal`, final commit 9871168d (reference 794f579e).
- **Four changes after my first test**, so I tested the final commit myself: the pencil is gone; the latest message stays whole when the box grows for dictation; the room under the folded conversation grows with the Text size; an Agent Builder notice counts as "no box".
- **My test** (`evidence/product-round-3-final/`): real touches in Chrome at 412 px Standard, 412 px Largest and 360 px Largest; 0 failed checks, no page errors. It covers the fold, the icon, the draft, the double tap, a growing box, dictation (4 times at two of the sizes, once at the third), the room under the last message and a reader further up. One tap of mine opened a tool card instead of folding: it was 14 px from the card, and Chrome moves a finger tap to the nearest control. Correct behavior.
- **Not rerun by me on this commit:** the Android walk and the sweep. Product reran both (29 steps; 124 screens, 0 failed). The changes don't touch the tap or keyboard rules.
- **Approval:** the final spec is approved through my test, under the founder's rule (SR-002).
- **Design:** the feed ignores a scroll event that arrives before its size change was handled; the room is in rem. Requirements unchanged, except for the link to the spec.
- **Classification:** Medium / Low, unchanged. Route: `/implementation_engineer`, directly, by the handoff rules.
- **The founder confirmed the approval (2027-01-01):** "Yeah, if it passes your review, then it's one automatic approval." I read this as approval of the design through my review. It names no release, so a release still needs his word.

### SR-011 — One beta release added to the requirements (2027-01-01)

- **Trigger:** the founder: "please write in the requirement, we need one beta review for this, a beta release for this."
- **Requirements:** REQ-REL-001, AC-018, AC-019, DEC-010 added; "releases" is no longer out of scope, except a stable release and store reviews. Approved by him with these words.
- **Design and code:** unchanged. Classification unchanged.
- I read "beta review" as the same thing as the beta release, not as a store review.

### SR-012 — Evidence decision DEC-011: skill tags on the phone (2027-01-01)

- **Trigger:** API/E2E asked how AC-003 is proved for a draft that holds only a skill tag.
- **Checked:** every writer of `requestedSkillNames` and every user of `skillTagging` in the product. The `/` menu exists on the desktop's run view and in Chat; `components/mobile` uses neither.
- **Decision:** the component tests are enough (`components/workspace/agent/__tests__/phone/AgentEventMonitor.phoneFold.spec.ts`, "keeps the text, file and skill through the tap", and the dot's tests). MSP-836-3 proves text, a file, the focus and the double tap on the phone build.
- **Unproved:** a skill tag in the folded box on the production phone build. Low risk: nobody can reach it today, and tags sit on the same draft as text and files. A ticket that brings tags to the phone tests it then.
- **Requirements' intended behavior, design and code:** unchanged.

### SR-013 — One tap folds, also with the keyboard open (2027-01-01)

- **Trigger:** the founder tried v1.5.24-beta.6 on his phone: folding takes two taps. Through the PM and then to me: "it feels weird when I have to click like two tabs and then it was collapsed to the keyboard icon ... Why not one tab, right? Whenever I click the middle". He calls the rest "super nice" and the blue dot "perfect".
- **Cause:** not a defect. UC-017 and AC-004 asked for it: with the keyboard open, the first tap only closes it. I kept that rule without asking him, although he had complained about two taps in December. December's fix covered only the other cause (the keyboard already closed with Android's Back).
- **Not confirmed:** whether the keyboard was open when he saw it. Every tap on the icon opens it, so it usually is. The new rule folds in one tap in both cases, so the answer does not change the work.
- **How other chat apps do it:** a short web search found no reliable description. The decision rests on his words, not on that.
- **Requirements:** UC-017 and AC-004 changed, DEC-012 and REQ-REL-002 added. Approved by the founder with the words above.
- **Design:** one early return removed from `usePhoneComposerFold.ts`. No change to the form, icon, dot or Stop.
- **Product:** the spec's TR-004 says two taps. The Product designer is asked to correct it. The screens do not change, so the build does not wait.
- **Classification:** Small / Low for this round. Route: `/implementation_engineer`, directly. The ticket folder is back in `tickets/in-progress/`; the delivered round's records stay as they are.
- **Beta confirmed by the founder (2027-01-01):** "remember we need to do a beta releas thanks". REQ-REL-002 now carries his own words. Nothing else changes.
- **Product's correction received (2027-01-01):** design repository `personal` @ 52b6eadf. TR-004 now says one tap; no screen changed. Its two added cases (dictating: the tap only closes the keyboard; already folded, typing in a card: the keyboard closes and the icon returns) are the ones in `design-spec.md`, SR-013. Product walked it in Chrome on an Android emulator with the real keyboard; the Android app and an iPhone remain for the build.
